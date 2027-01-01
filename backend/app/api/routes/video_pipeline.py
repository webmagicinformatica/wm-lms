"""The external video pipeline talking to the LMS (Phase 8d,
docs/course-studio.md "Video pipeline (8d)"; lab walkthroughs P9-30).

No user login: every request carries the pipeline token in X-Pipeline-Token
(only its sha256 is stored, on the course studio settings row). The token can
only claim lessons that need a video, get Blob upload links for them, attach
a Blob or YouTube video to a lesson that has no other video, list empty
coming-soon/draft courses and import an outline into one. It can't publish
anything or change a lesson that already has a video. Works whether or not
the AI course studio is switched on, and never calls an AI model.
"""

import asyncio
import hmac
import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Body, Depends, Header, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.course import (
    VIDEO_TRACK_LANGS,
    Course,
    Lesson,
    LessonType,
    LessonVideoTrack,
    Section,
    SectionLesson,
    VideoProvider,
)
from app.models.course_studio import VideoPipelineLesson
from app.models.lab import Lab, LabVideoProvider, LabVideoTrack, VideoPipelineLab
from app.schemas.video_pipeline import (
    AttachBlob,
    AttachIn,
    AttachOut,
    ClaimedLesson,
    ClaimIn,
    ClaimOut,
    EmptyCourse,
    LabAttachIn,
    OutlineIn,
    OutlineOut,
    OutlineSectionOut,
    PipelineStatus,
    ReleaseOut,
    TrackAttachIn,
    UploadOut,
)
from app.services import storage
from app.services import video_pipeline as vp
from app.services.course_studio.html import html_to_text, markdown_to_html
from app.services.course_studio.settings import get_studio_settings

log = logging.getLogger(__name__)

_UNAUTHORISED = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Bad pipeline token")
HAS_VIDEO = "This lesson already has a video."


async def require_pipeline_token(
    x_pipeline_token: str | None = Header(default=None), db: AsyncSession = Depends(get_db)
) -> None:
    if not x_pipeline_token:
        raise _UNAUTHORISED
    s = await get_studio_settings(db)
    if not s.pipeline_token_hash:
        raise _UNAUTHORISED
    if not hmac.compare_digest(vp.hash_token(x_pipeline_token), s.pipeline_token_hash):
        raise _UNAUTHORISED


router = APIRouter(
    prefix="/api/video-pipeline",
    tags=["video-pipeline"],
    dependencies=[Depends(rate_limit("video-pipeline", 3000, 3600)), Depends(require_pipeline_token)],
)


def _limit(scope: str, n: int):
    return [Depends(rate_limit(f"video-pipeline-{scope}", n, 3600))]


def _conflict(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)


async def _locked_lesson(db: AsyncSession, lesson_id: uuid.UUID) -> Lesson:
    """The lesson, its row locked until the commit (claims skip it meanwhile)."""
    lesson = await db.scalar(
        select(Lesson).where(Lesson.id == lesson_id).with_for_update().execution_options(populate_existing=True)
    )
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson


def _own_blob(lesson: Lesson) -> str | None:
    """The lesson's current video when it is this lesson's pipeline Blob upload."""
    return storage.pipeline_video_blob(lesson.video_url, lesson.id)


NOT_CLAIMED = "Claim this lesson first: it has no live claim (claims last 7 days and end on release)."
NOT_ELIGIBLE = "This lesson isn't only in coming-soon, draft or published courses, so the pipeline can't change it."
NO_UPLOAD = "The video wasn't uploaded."
LOCKED_IN = "This lesson's pipeline video was attached more than 3 days ago, so the pipeline can't replace it now."


def _replaceable_own_blob(lesson: Lesson, row: VideoPipelineLesson | None, now: datetime) -> str | None:
    """None when the lesson has no video, or its YouTube video is being moved to Blob (P8-27). When its video is this lesson's
    pipeline Blob, its blob name, but only while the pipeline may still
    replace it (attached within 3 days, still claimed, or claimed for a
    re-render by `rerender_video_lessons`); 409 otherwise,
    and for any other video."""
    if not (lesson.video_url or "").strip():
        return None
    own = _own_blob(lesson)
    if own is None:
        if vp.youtube_move_claim(lesson, row, now):  # P8-27: its YouTube video stays until the Blob one is attached
            return None
        raise _conflict(HAS_VIDEO)
    if not (vp.recently_attached_blob(row, now) or vp.live_claim(row, now) or vp.rerender_claim(row, now)):
        raise _conflict(LOCKED_IN)
    return own


async def _check_blob_rules(
    db: AsyncSession, lesson: Lesson, row: VideoPipelineLesson | None, now: datetime
) -> str | None:
    """Upload and Blob attach: the lesson is used only in courses the pipeline
    works on, and has a live claim (or its own Blob video attached within 3
    days: a re-render). Returns the current own blob name, if any."""
    own = _replaceable_own_blob(lesson, row, now)
    if not vp.in_work_courses(await vp.lesson_course_statuses(db, lesson.id)):
        raise _conflict(NOT_ELIGIBLE)
    if own is None and not vp.live_claim(row, now):
        raise _conflict(NOT_CLAIMED)
    return own


async def _row(db: AsyncSession, lesson_id: uuid.UUID) -> VideoPipelineLesson | None:
    return await db.scalar(
        select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == lesson_id)
        .execution_options(populate_existing=True)
    )


# Deletes pipeline blobs no lesson, lab or track still uses (after the commit).
_delete_blobs = vp.delete_unused_blobs


async def _check_uploaded(video_blob: str) -> None:
    """409 unless the .mp4 exists, isn't empty and was uploaded as video/mp4."""
    from azure.core.exceptions import ResourceNotFoundError

    try:
        props = await asyncio.to_thread(storage.get_blob_properties, video_blob)
    except ResourceNotFoundError:
        raise _conflict(NO_UPLOAD) from None
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc
    except Exception as exc:  # noqa: BLE001
        log.warning("video pipeline: couldn't read blob %s: %s", video_blob, exc)
        raise HTTPException(status_code=503, detail="Couldn't check the upload. Try again.") from exc
    content_type = (getattr(getattr(props, "content_settings", None), "content_type", None) or "").split(";")[0]
    if not (getattr(props, "size", 0) or 0) > 0 or content_type.strip().lower() != "video/mp4":
        raise _conflict(NO_UPLOAD)


@router.post("/claim", response_model=ClaimOut, dependencies=_limit("claim", 120))
async def claim(payload: ClaimIn | None = None, db: AsyncSession = Depends(get_db)) -> ClaimOut:
    payload = payload or ClaimIn()
    s = await get_studio_settings(db)
    lessons = await vp.claim_lessons(db, s, payload.limit, payload.course_id)
    return ClaimOut(lessons=[ClaimedLesson(**ls) for ls in lessons])


@router.post("/lessons/{lesson_id}/release", response_model=ReleaseOut, dependencies=_limit("release", 600))
async def release(lesson_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> ReleaseOut:
    lesson = await _locked_lesson(db, lesson_id)
    row = await _row(db, lesson_id)
    if row is None:
        raise HTTPException(status_code=404, detail="This lesson was never claimed.")
    if row.status in ("blob", "youtube") and (lesson.video_url or "").strip():
        raise _conflict("This lesson already has its video attached.")
    row.status = "released"
    await db.commit()
    return ReleaseOut(released=True)


@router.post("/lessons/{lesson_id}/upload", response_model=UploadOut, dependencies=_limit("upload", 600))
async def upload(lesson_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> UploadOut:
    lesson = await _locked_lesson(db, lesson_id)
    row = await _row(db, lesson_id)
    now = datetime.now(timezone.utc)
    await _check_blob_rules(db, lesson, row, now)
    upload_id = uuid.uuid4()
    video_blob, captions_blob = storage.pipeline_blob_names(lesson.id, upload_id)
    try:
        video_put_url = storage.blob_write_sas_url(video_blob, vp.UPLOAD_TTL)
        captions_put_url = storage.blob_write_sas_url(captions_blob, vp.UPLOAD_TTL)
        chapters_put_url = storage.blob_write_sas_url(storage.chapters_blob_name(video_blob), vp.UPLOAD_TTL)
    except (KeyError, ValueError) as exc:
        log.error("video pipeline: storage not configured: %s", exc)
        raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc
    previous = row.upload_id  # rules above guarantee a row
    row.upload_id = upload_id
    row.updated_at = now
    await db.commit()
    if previous and previous != upload_id:
        await _delete_blobs(db, storage.companion_blobs(storage.pipeline_blob_names(lesson.id, previous)[0]))
    return UploadOut(
        upload_id=upload_id, video_put_url=video_put_url, captions_put_url=captions_put_url,
        chapters_put_url=chapters_put_url,
        expires_at=now + vp.UPLOAD_TTL,
    )


@router.post("/lessons/{lesson_id}/attach", response_model=AttachOut, dependencies=_limit("attach", 600))
async def attach(lesson_id: uuid.UUID, payload: AttachIn = Body(...), db: AsyncSession = Depends(get_db)) -> AttachOut:
    """Attaches to the lesson itself, so the video shows everywhere the lesson is used."""
    lesson = await _locked_lesson(db, lesson_id)
    row = await _row(db, lesson_id)
    now = datetime.now(timezone.utc)
    to_delete: list[str] = []
    if isinstance(payload, AttachBlob):
        own = await _check_blob_rules(db, lesson, row, now)
        if row.upload_id != payload.upload_id:
            raise _conflict("That upload_id isn't this lesson's latest upload. Ask for a new upload link.")
        video_blob, _ = storage.pipeline_blob_names(lesson.id, payload.upload_id)
        try:
            video_url = storage.blob_public_url(video_blob)
        except (KeyError, ValueError) as exc:
            raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc
        await _check_uploaded(video_blob)
        if own and own != video_blob:  # an earlier upload this one replaces
            to_delete += storage.companion_blobs(own)
        lesson.video_provider = VideoProvider.S3
        row.status = "blob"
    else:
        if row is not None and row.status == "blob" and _own_blob(lesson) is not None:
            # The one switch from the pipeline's own Blob video to YouTube is
            # allowed at any age: the Blob copy was the stand-in until YouTube.
            own = _own_blob(lesson)
        else:
            if vp.youtube_move_claim(lesson, row, now):  # P8-27: that claim is for a Blob video only
                raise _conflict("This lesson is being moved from YouTube to a Blob video; attach the Blob upload.")
            own = _replaceable_own_blob(lesson, row, now)
        if row is None or row.status not in ("claimed", "blob"):
            raise _conflict(NOT_CLAIMED)
        video_url = f"https://www.youtube.com/watch?v={payload.youtube_id}"
        if own:
            to_delete += storage.companion_blobs(own)
        if row.upload_id:
            to_delete += storage.companion_blobs(storage.pipeline_blob_names(lesson.id, row.upload_id)[0])
        lesson.video_provider = VideoProvider.YOUTUBE
        row.status = "youtube"
        row.youtube_id = payload.youtube_id
    lesson.type = LessonType.VIDEO
    lesson.video_url = video_url
    if payload.duration_seconds is not None:
        lesson.duration_seconds = payload.duration_seconds
    row.attached_at = now
    row.rerender_until = None
    row.updated_at = now
    await db.commit()
    if to_delete:
        await _delete_blobs(db, to_delete)
    return AttachOut(attached=True, video_url=video_url)


# ---------- other-language videos (Phase 9c) ----------

NO_ENGLISH = "This lesson's own video isn't a pipeline Blob video yet; the English video comes first."


def _track_lang(lang: str) -> str:
    if lang not in VIDEO_TRACK_LANGS:
        raise HTTPException(status_code=404, detail="Unknown language")
    return lang


async def _check_track_rules(db: AsyncSession, lesson: Lesson) -> None:
    """A language track sits next to the lesson's own pipeline Blob video, in
    courses the pipeline works on. It can be replaced at any time: it is
    always the pipeline's own upload, and the English video stays as it is."""
    if _own_blob(lesson) is None:
        raise _conflict(NO_ENGLISH)
    if not vp.in_work_courses(await vp.lesson_course_statuses(db, lesson.id)):
        raise _conflict(NOT_ELIGIBLE)


async def _track(db: AsyncSession, lesson_id: uuid.UUID, lang: str) -> LessonVideoTrack | None:
    return await db.scalar(
        select(LessonVideoTrack).where(LessonVideoTrack.lesson_id == lesson_id, LessonVideoTrack.lang == lang)
        .with_for_update().execution_options(populate_existing=True)
    )


@router.post("/lessons/{lesson_id}/tracks/{lang}/upload", response_model=UploadOut, dependencies=_limit("upload", 600))
async def track_upload(lesson_id: uuid.UUID, lang: str, db: AsyncSession = Depends(get_db)) -> UploadOut:
    lang = _track_lang(lang)
    lesson = await _locked_lesson(db, lesson_id)
    await _check_track_rules(db, lesson)
    track = await _track(db, lesson_id, lang)
    now = datetime.now(timezone.utc)
    upload_id = uuid.uuid4()
    video_blob, captions_blob = storage.pipeline_blob_names(lesson.id, upload_id)
    try:
        video_put_url = storage.blob_write_sas_url(video_blob, vp.UPLOAD_TTL)
        captions_put_url = storage.blob_write_sas_url(captions_blob, vp.UPLOAD_TTL)
        chapters_put_url = storage.blob_write_sas_url(storage.chapters_blob_name(video_blob), vp.UPLOAD_TTL)
    except (KeyError, ValueError) as exc:
        log.error("video pipeline: storage not configured: %s", exc)
        raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc
    previous = None
    if track is None:
        track = LessonVideoTrack(lesson_id=lesson.id, lang=lang)
        db.add(track)
    else:
        previous = track.upload_id
    track.upload_id = upload_id
    track.updated_at = now
    await db.commit()
    attached = storage.pipeline_video_blob(track.video_url, lesson.id) if track.video_url else None
    if previous and previous != upload_id:  # an upload link that was never attached
        prev_blob = storage.pipeline_blob_names(lesson.id, previous)[0]
        if prev_blob != attached:
            await _delete_blobs(db, storage.companion_blobs(prev_blob))
    return UploadOut(
        upload_id=upload_id, video_put_url=video_put_url, captions_put_url=captions_put_url,
        chapters_put_url=chapters_put_url, expires_at=now + vp.UPLOAD_TTL,
    )


@router.post("/lessons/{lesson_id}/tracks/{lang}/attach", response_model=AttachOut, dependencies=_limit("attach", 600))
async def track_attach(
    lesson_id: uuid.UUID, lang: str, payload: TrackAttachIn = Body(...), db: AsyncSession = Depends(get_db)
) -> AttachOut:
    lang = _track_lang(lang)
    lesson = await _locked_lesson(db, lesson_id)
    await _check_track_rules(db, lesson)
    track = await _track(db, lesson_id, lang)
    if track is None or track.upload_id != payload.upload_id:
        raise _conflict("That upload_id isn't this track's latest upload. Ask for a new upload link.")
    video_blob, _ = storage.pipeline_blob_names(lesson.id, payload.upload_id)
    try:
        video_url = storage.blob_public_url(video_blob)
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc
    await _check_uploaded(video_blob)
    old = storage.pipeline_video_blob(track.video_url, lesson.id) if track.video_url else None
    now = datetime.now(timezone.utc)
    track.video_url = video_url
    if payload.duration_seconds is not None:
        track.duration_seconds = payload.duration_seconds
    track.attached_at = now
    track.updated_at = now
    await db.commit()
    if old and old != video_blob:
        await _delete_blobs(db, storage.companion_blobs(old))
    return AttachOut(attached=True, video_url=video_url)


# ---------- lab walkthrough videos (P9-30) ----------
#
# Labs have no claim queue: the pipeline never picks labs by itself, it names
# each lab by id (from its job files), and the rules below only let it fill a
# lab that has no video, or replace its own Blob video for 3 days after
# attaching it. A video someone else set is never touched; the row lock and
# the latest-upload_id check keep two runs from mixing their files.

LAB_HAS_VIDEO = "This lab already has a video."
LAB_NOT_ELIGIBLE = (
    "This lab isn't attached only to coming-soon, draft or published courses, so the pipeline can't change it."
)
LAB_LOCKED_IN = (
    "This lab's pipeline video was attached more than 3 days ago, so the pipeline can't replace it now "
    "(an admin can allow it for 7 days with rerender_video_labs)."
)
LAB_NO_ENGLISH = "This lab's own video isn't a pipeline Blob video yet; the English video comes first."
LAB_REPLACING = "This lab's English video is being replaced (rerender_video_labs); attach the new English video first."
LAB_STALE_UPLOAD = "That upload_id isn't this lab's latest upload. Ask for a new upload link."


async def _locked_lab(db: AsyncSession, lab_id: uuid.UUID) -> Lab:
    """The lab, its row locked until the commit."""
    lab = await db.scalar(
        select(Lab).where(Lab.id == lab_id).with_for_update().execution_options(populate_existing=True)
    )
    if lab is None:
        raise HTTPException(status_code=404, detail="Lab not found")
    return lab


async def _lab_row(db: AsyncSession, lab_id: uuid.UUID) -> VideoPipelineLab | None:
    return await db.scalar(
        select(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab_id).execution_options(populate_existing=True)
    )


def _upload_links(video_blob: str, captions_blob: str) -> tuple[str, str, str]:
    try:
        return (
            storage.blob_write_sas_url(video_blob, vp.UPLOAD_TTL),
            storage.blob_write_sas_url(captions_blob, vp.UPLOAD_TTL),
            storage.blob_write_sas_url(storage.chapters_blob_name(video_blob), vp.UPLOAD_TTL),
        )
    except (KeyError, ValueError) as exc:
        log.error("video pipeline: storage not configured: %s", exc)
        raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc


def _public_url(video_blob: str) -> str:
    try:
        return storage.blob_public_url(video_blob)
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=503, detail="File storage isn't configured on the LMS") from exc


async def _check_lab_rules(db: AsyncSession, lab: Lab, row: VideoPipelineLab | None, now: datetime) -> str | None:
    """Upload and attach: the lab is attached only to courses the pipeline
    works on, and has no video, or its own pipeline Blob video attached in
    the last 3 days (a re-render). Returns that own blob name, if any."""
    own = None
    if (lab.video_url or "").strip():
        own = storage.pipeline_lab_video_blob(lab.video_url, lab.id)
        if own is None:
            raise _conflict(LAB_HAS_VIDEO)
        if not (vp.recently_attached_lab(row, now) or vp.lab_rerender_claim(row, now)):
            raise _conflict(LAB_LOCKED_IN)
    if not vp.in_work_courses(await vp.lab_course_statuses(db, lab.id)):
        raise _conflict(LAB_NOT_ELIGIBLE)
    return own


@router.post("/labs/{lab_id}/upload", response_model=UploadOut, dependencies=_limit("upload", 600))
async def lab_upload(lab_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> UploadOut:
    lab = await _locked_lab(db, lab_id)
    row = await _lab_row(db, lab_id)
    now = datetime.now(timezone.utc)
    await _check_lab_rules(db, lab, row, now)
    upload_id = uuid.uuid4()
    video_blob, captions_blob = storage.pipeline_lab_blob_names(lab.id, upload_id)
    video_put_url, captions_put_url, chapters_put_url = _upload_links(video_blob, captions_blob)
    if row is None:
        row = VideoPipelineLab(lab_id=lab.id)
        db.add(row)
    previous = row.upload_id
    row.upload_id = upload_id
    row.updated_at = now
    await db.commit()
    if previous and previous != upload_id:  # _delete_blobs keeps the one the lab still plays
        await _delete_blobs(db, storage.companion_blobs(storage.pipeline_lab_blob_names(lab.id, previous)[0]))
    return UploadOut(
        upload_id=upload_id, video_put_url=video_put_url, captions_put_url=captions_put_url,
        chapters_put_url=chapters_put_url, expires_at=now + vp.UPLOAD_TTL,
    )


@router.post("/labs/{lab_id}/attach", response_model=AttachOut, dependencies=_limit("attach", 600))
async def lab_attach(lab_id: uuid.UUID, payload: LabAttachIn = Body(...), db: AsyncSession = Depends(get_db)) -> AttachOut:
    """Attaches to the lab itself, so the video shows in every course that uses the lab."""
    lab = await _locked_lab(db, lab_id)
    row = await _lab_row(db, lab_id)
    now = datetime.now(timezone.utc)
    own = await _check_lab_rules(db, lab, row, now)
    if row is None or row.upload_id != payload.upload_id:
        raise _conflict(LAB_STALE_UPLOAD)
    video_blob, _ = storage.pipeline_lab_blob_names(lab.id, payload.upload_id)
    video_url = _public_url(video_blob)
    await _check_uploaded(video_blob)
    # A first recording (the lab had no video), or a replacement an admin allowed with rerender_video_labs (a lab
    # re-recorded after its guide changed): tracks made for the earlier video go. A new track in the same lab-render
    # run attaches after the English video, so it is kept (LV-15).
    fresh = own is None or vp.lab_rerender_claim(row, now)
    stale = await vp.drop_lab_tracks(db, lab) if fresh else []
    lab.video_provider = LabVideoProvider.S3
    lab.video_url = video_url
    if payload.duration_seconds is not None:
        lab.duration_seconds = payload.duration_seconds
    row.attached_at = now
    row.rerender_until = None
    row.updated_at = now
    await db.commit()
    if own and own != video_blob:  # the earlier upload this one replaces
        stale += storage.companion_blobs(own)
    if stale:
        await _delete_blobs(db, stale)
    return AttachOut(attached=True, video_url=video_url)


async def _check_lab_track_rules(db: AsyncSession, lab: Lab) -> None:
    """Like lesson tracks: next to the lab's own pipeline Blob video, in
    courses the pipeline works on; replaceable at any time."""
    if storage.pipeline_lab_video_blob(lab.video_url, lab.id) is None:
        raise _conflict(LAB_NO_ENGLISH)
    # While a replacement is allowed, a track would go live next to the old English video and then be dropped by the
    # new one's attach (LV-15): the English video comes first.
    row = await db.scalar(
        select(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab.id).execution_options(populate_existing=True)
    )
    if vp.lab_rerender_claim(row, datetime.now(timezone.utc)):
        raise _conflict(LAB_REPLACING)
    if not vp.in_work_courses(await vp.lab_course_statuses(db, lab.id)):
        raise _conflict(LAB_NOT_ELIGIBLE)


async def _lab_track(db: AsyncSession, lab_id: uuid.UUID, lang: str) -> LabVideoTrack | None:
    return await db.scalar(
        select(LabVideoTrack).where(LabVideoTrack.lab_id == lab_id, LabVideoTrack.lang == lang)
        .with_for_update().execution_options(populate_existing=True)
    )


@router.post("/labs/{lab_id}/tracks/{lang}/upload", response_model=UploadOut, dependencies=_limit("upload", 600))
async def lab_track_upload(lab_id: uuid.UUID, lang: str, db: AsyncSession = Depends(get_db)) -> UploadOut:
    lang = _track_lang(lang)
    lab = await _locked_lab(db, lab_id)
    await _check_lab_track_rules(db, lab)
    track = await _lab_track(db, lab_id, lang)
    now = datetime.now(timezone.utc)
    upload_id = uuid.uuid4()
    video_blob, captions_blob = storage.pipeline_lab_blob_names(lab.id, upload_id)
    video_put_url, captions_put_url, chapters_put_url = _upload_links(video_blob, captions_blob)
    previous = None
    if track is None:
        track = LabVideoTrack(lab_id=lab.id, lang=lang)
        db.add(track)
    else:
        previous = track.upload_id
    track.upload_id = upload_id
    track.updated_at = now
    await db.commit()
    if previous and previous != upload_id:  # an upload link that was never attached
        await _delete_blobs(db, storage.companion_blobs(storage.pipeline_lab_blob_names(lab.id, previous)[0]))
    return UploadOut(
        upload_id=upload_id, video_put_url=video_put_url, captions_put_url=captions_put_url,
        chapters_put_url=chapters_put_url, expires_at=now + vp.UPLOAD_TTL,
    )


@router.post("/labs/{lab_id}/tracks/{lang}/attach", response_model=AttachOut, dependencies=_limit("attach", 600))
async def lab_track_attach(
    lab_id: uuid.UUID, lang: str, payload: TrackAttachIn = Body(...), db: AsyncSession = Depends(get_db)
) -> AttachOut:
    lang = _track_lang(lang)
    lab = await _locked_lab(db, lab_id)
    await _check_lab_track_rules(db, lab)
    track = await _lab_track(db, lab_id, lang)
    if track is None or track.upload_id != payload.upload_id:
        raise _conflict("That upload_id isn't this track's latest upload. Ask for a new upload link.")
    video_blob, _ = storage.pipeline_lab_blob_names(lab.id, payload.upload_id)
    video_url = _public_url(video_blob)
    await _check_uploaded(video_blob)
    old = storage.pipeline_lab_video_blob(track.video_url, lab.id) if track.video_url else None
    now = datetime.now(timezone.utc)
    track.video_url = video_url
    if payload.duration_seconds is not None:
        track.duration_seconds = payload.duration_seconds
    track.attached_at = now
    track.updated_at = now
    await db.commit()
    if old and old != video_blob:
        await _delete_blobs(db, storage.companion_blobs(old))
    return AttachOut(attached=True, video_url=video_url)


@router.get("/courses/empty", response_model=list[EmptyCourse], dependencies=_limit("courses", 120))
async def empty_courses(db: AsyncSession = Depends(get_db)) -> list[EmptyCourse]:
    courses = await db.scalars(
        vp.empty_courses_query()
        .options(selectinload(Course.tags), selectinload(Course.category))
        .order_by(Course.created_at, Course.id)
    )
    return [
        EmptyCourse(
            course_id=c.id, title=c.title, slug=c.slug, status=c.status.value,
            description=html_to_text(c.description), who_this_is_for=list(c.who_this_is_for or []),
            prerequisites=list(c.prerequisites or []), learning_outcomes=list(c.learning_outcomes or []),
            tags=[t.name for t in c.tags], category=c.category.name if c.category else None,
        )
        for c in courses
    ]


_NOT_EMPTY = "An outline can only be imported into a coming-soon or draft course that has no sections."


@router.post(
    "/courses/{course_id}/outline", response_model=OutlineOut, status_code=201, dependencies=_limit("outline", 60)
)
async def import_outline(course_id: uuid.UUID, payload: OutlineIn, db: AsyncSession = Depends(get_db)) -> OutlineOut:
    course = await db.scalar(
        select(Course).where(Course.id == course_id).with_for_update().execution_options(populate_existing=True)
    )
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    if course.status not in vp.OUTLINE_STATUSES:
        raise _conflict(_NOT_EMPTY)
    if await db.scalar(select(func.count()).select_from(Section).where(Section.course_id == course.id)):
        raise _conflict(_NOT_EMPTY)
    out: list[OutlineSectionOut] = []
    for si, sec in enumerate(payload.sections):
        section = Section(course_id=course.id, title=sec.title, order=si)
        db.add(section)
        await db.flush()
        lesson_ids: list[uuid.UUID] = []
        for pi, it in enumerate(sec.lessons):
            lesson = Lesson(
                instructor_id=course.instructor_id, title=it.title, type=LessonType.TEXT,
                body_content=markdown_to_html(it.body_markdown).strip() or None,
                duration_seconds=it.minutes * 60 if it.minutes else None,
            )
            db.add(lesson)
            await db.flush()
            # Lessons and quizzes share one order space in a section; even
            # slots for lessons leave the odd one after each for a quiz.
            db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=pi * 2))
            lesson_ids.append(lesson.id)
        out.append(OutlineSectionOut(id=section.id, title=section.title, lesson_ids=lesson_ids))
    description = (payload.description_markdown or "").strip()
    if description and not html_to_text(course.description).strip():
        course.description = markdown_to_html(description).strip()
    await db.commit()
    return OutlineOut(sections=out)


@router.get("/status", response_model=PipelineStatus, dependencies=_limit("status", 600))
async def pipeline_status(db: AsyncSession = Depends(get_db)) -> PipelineStatus:
    counts, _ = await vp.status_counts(db, await get_studio_settings(db))
    return PipelineStatus(**counts)
