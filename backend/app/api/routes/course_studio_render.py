"""The video renderer (GitHub Actions in wm-course-renderer) talking to the
LMS. No user login: every request is signed with the shared render secret
(app/services/course_studio/render.py), and a render_id only works for the
latest render of one lesson."""

import logging
import uuid

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import decrypt_secret
from app.database import get_db
from app.models.course import Course, Lesson, LessonType, VideoProvider
from app.models.course_studio import CourseGenItem, CourseGenJob
from app.schemas.course_studio import RenderCallback, RenderJobOut, RenderUpload
from app.services import storage
from app.services.course_studio import render
from app.services.course_studio.settings import get_studio_settings

log = logging.getLogger(__name__)

router = APIRouter(prefix="/api/course-studio/render", tags=["course-studio-render"])

MAX_CALLBACK_BYTES = 64 * 1024

_UNAUTHORISED = HTTPException(status_code=401, detail="Bad or expired signature")


async def _signed_item(
    render_id: str,
    db: AsyncSession,
    timestamp: str | None,
    signature: str | None,
    *,
    method: str,
    action: str,
    body: bytes = b"",
) -> CourseGenItem:
    s = await get_studio_settings(db)
    secret = decrypt_secret(s.encrypted_render_secret) if s.encrypted_render_secret else ""
    if not render.verify_signature(secret, render_id, timestamp, signature, method=method, action=action, body=body):
        raise _UNAUTHORISED
    try:
        rid = uuid.UUID(render_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Unknown render") from None
    item = await db.scalar(select(CourseGenItem).where(CourseGenItem.render_id == rid))
    if item is None:
        raise HTTPException(status_code=404, detail="Unknown render")
    return item


@router.get("/{render_id}/job", response_model=RenderJobOut)
async def render_job(
    render_id: str,
    db: AsyncSession = Depends(get_db),
    x_render_timestamp: str | None = Header(default=None),
    x_render_signature: str | None = Header(default=None),
) -> RenderJobOut:
    item = await _signed_item(render_id, db, x_render_timestamp, x_render_signature, method="GET", action="job")
    if not render.can_render(item):
        raise HTTPException(status_code=409, detail="This lesson has no script or scene plan")
    s = await get_studio_settings(db)
    job = await db.get(CourseGenJob, item.job_id)
    course_title = ""
    if job is not None and job.course_id:
        course_title = await db.scalar(select(Course.title).where(Course.id == job.course_id)) or ""
    video_blob, captions_blob = render.blob_names(item)
    try:
        upload = RenderUpload(
            video_put_url=storage.blob_write_sas_url(video_blob, render.UPLOAD_TTL),
            captions_put_url=storage.blob_write_sas_url(captions_blob, render.UPLOAD_TTL),
        )
    except (KeyError, ValueError) as exc:
        log.error("course studio render: storage not configured: %s", exc)
        raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc
    return RenderJobOut(
        lesson_title=item.title, course_title=course_title or (job.topic if job else ""), brand=s.brand_name,
        script=item.script, scene_plan=item.scene_plan, voice=render.VOICE, upload=upload,
    )


@router.post("/{render_id}/callback")
async def render_callback(
    render_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    x_render_timestamp: str | None = Header(default=None),
    x_render_signature: str | None = Header(default=None),
) -> dict:
    # The signature covers the raw body, so it is read before parsing; it is
    # small (status, seconds, a short error), so anything big is refused unread.
    try:
        declared = int(request.headers.get("content-length") or 0)
    except ValueError:
        declared = 0
    if declared > MAX_CALLBACK_BYTES:
        raise HTTPException(status_code=413, detail="Callback body too large")
    raw = b""
    async for chunk in request.stream():
        raw += chunk
        if len(raw) > MAX_CALLBACK_BYTES:
            raise HTTPException(status_code=413, detail="Callback body too large")
    item = await _signed_item(
        render_id, db, x_render_timestamp, x_render_signature, method="POST", action="callback", body=raw
    )
    try:
        payload = RenderCallback.model_validate_json(raw)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail="Bad callback body") from exc
    if payload.run_url:
        item.render_run_url = payload.run_url
    if payload.status == "rendering":
        if item.render_status != "done":
            item.render_status = "rendering"
    elif payload.status == "failed":
        item.render_status = "failed"
        item.render_error = (payload.error or "The render failed (no reason given).")[:4000]
    else:
        video_blob, captions_blob = render.blob_names(item)
        seconds = round(payload.seconds) if payload.seconds else None
        item.render_status = "done"
        item.render_error = None
        item.video_blob = video_blob
        item.captions_blob = captions_blob
        item.video_seconds = seconds
        lesson = await db.get(Lesson, item.lesson_id) if item.lesson_id else None
        if lesson is not None:
            # The reading notes stay as the lesson's text under the video.
            lesson.type = LessonType.VIDEO
            lesson.video_provider = VideoProvider.S3
            lesson.video_url = storage.blob_public_url(video_blob)
            if seconds:
                lesson.duration_seconds = seconds
    await db.commit()
    return {"ok": True, "render_status": item.render_status}
