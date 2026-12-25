"""Stable content keys for lessons and labs, and the "has a video" rule the importers share (P10-02).

A key is the content library's name for a lesson or lab: "core-git.01" (a library lesson),
"git-for-beginners.03" (a course's own lesson), "azure-foundation.lab-setup" (a lab). Importers match on the
key first and fall back to the title; a title match then gets the key, if no other row holds it yet.

Importers never delete a lesson or lab that has a video. "Has a video" means any of:
- `video_url` set (or, for lessons, type VIDEO);
- a video pipeline upload (a VideoPipelineLesson / VideoPipelineLab row with an upload, a YouTube id or an
  attach time; a bare claim with nothing uploaded does not count);
- any other-language video track row.
Such a row is detached (unlinked from the course) or left where it is, with a warning, never deleted.

One exception, for rebuilding the old YouTube courses (owner, 24 Dec, OC3): `youtube_only_lessons` and
`youtube_only_labs` find rows whose only video is a YouTube link (no Blob upload, nothing attached by the pipeline,
no other-language track; a pipeline row holding only a YouTube id doesn't protect them here). The importer's
`rebuild_published` replace may delete those, after the backup has kept their links and pipeline rows.
"""

from __future__ import annotations

import uuid
from collections.abc import Iterable

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Lesson, LessonType, LessonVideoTrack
from app.models.course_studio import VideoPipelineLesson
from app.models.lab import Lab, LabVideoTrack, VideoPipelineLab
from app.services.youtube import extract_youtube_video_id

KEY_MAX = 128


def clean_key(value) -> str | None:
    """A bundle's key as stored: trimmed, None when empty or too long to store."""
    key = str(value or "").strip()
    return key if key and len(key) <= KEY_MAX else None


def lab_key(course_slug: str, value) -> str | None:
    """A lab's global key. Bundles name labs within their course ("01-1", "setup"), so those get the course
    in front ("<slug>.lab-01-1"); a key that already has a dot is a library key and is kept as it is."""
    key = clean_key(value)
    if key is None:
        return None
    return key if "." in key else clean_key(f"{course_slug}.lab-{key}")


async def keyed(db: AsyncSession, model, keys: Iterable[str]) -> dict[str, uuid.UUID]:
    """key -> id of the rows (Lesson or Lab) that already hold any of these keys."""
    keys = [k for k in set(keys) if k]
    if not keys:
        return {}
    rows = await db.execute(select(model.key, model.id).where(model.key.in_(keys)))
    return {k: i for k, i in rows.all()}


async def lessons_with_video(db: AsyncSession, ids: Iterable[uuid.UUID]) -> set[uuid.UUID]:
    ids = list(set(ids))
    if not ids:
        return set()
    found = set(
        (await db.scalars(
            select(Lesson.id).where(Lesson.id.in_(ids), or_(Lesson.video_url.is_not(None) & (Lesson.video_url != ""),
                                                            Lesson.type == LessonType.VIDEO))
        )).all()
    )
    found |= set((await db.scalars(select(LessonVideoTrack.lesson_id).where(LessonVideoTrack.lesson_id.in_(ids)))).all())
    found |= set(
        (await db.scalars(
            select(VideoPipelineLesson.lesson_id).where(
                VideoPipelineLesson.lesson_id.in_(ids),
                or_(VideoPipelineLesson.upload_id.is_not(None), VideoPipelineLesson.youtube_id.is_not(None),
                    VideoPipelineLesson.attached_at.is_not(None)),
            )
        )).all()
    )
    return found


async def labs_with_video(db: AsyncSession, ids: Iterable[uuid.UUID]) -> set[uuid.UUID]:
    ids = list(set(ids))
    if not ids:
        return set()
    found = set(
        (await db.scalars(select(Lab.id).where(Lab.id.in_(ids), Lab.video_url.is_not(None), Lab.video_url != ""))).all()
    )
    found |= set((await db.scalars(select(LabVideoTrack.lab_id).where(LabVideoTrack.lab_id.in_(ids)))).all())
    found |= set(
        (await db.scalars(
            select(VideoPipelineLab.lab_id).where(
                VideoPipelineLab.lab_id.in_(ids),
                or_(VideoPipelineLab.upload_id.is_not(None), VideoPipelineLab.attached_at.is_not(None)),
            )
        )).all()
    )
    return found


async def youtube_only_lessons(db: AsyncSession, ids: Iterable[uuid.UUID]) -> set[uuid.UUID]:
    """Lessons whose only video is a YouTube link: `video_url` is a YouTube URL, no other-language track, and no
    video pipeline row with a Blob upload or an attach time (a claim that only keeps the YouTube id is fine)."""
    ids = list(set(ids))
    if not ids:
        return set()
    rows = (await db.execute(select(Lesson.id, Lesson.video_url).where(Lesson.id.in_(ids)))).all()
    found = {lid for lid, url in rows if url and extract_youtube_video_id(url)}
    if not found:
        return set()
    found -= set((await db.scalars(select(LessonVideoTrack.lesson_id).where(LessonVideoTrack.lesson_id.in_(found)))).all())
    found -= set(
        (await db.scalars(
            select(VideoPipelineLesson.lesson_id).where(
                VideoPipelineLesson.lesson_id.in_(found),
                or_(VideoPipelineLesson.upload_id.is_not(None), VideoPipelineLesson.attached_at.is_not(None)),
            )
        )).all()
    )
    return found


async def youtube_only_labs(db: AsyncSession, ids: Iterable[uuid.UUID]) -> set[uuid.UUID]:
    """Labs whose only video is a YouTube link (as `youtube_only_lessons`)."""
    ids = list(set(ids))
    if not ids:
        return set()
    rows = (await db.execute(select(Lab.id, Lab.video_url).where(Lab.id.in_(ids)))).all()
    found = {lid for lid, url in rows if url and extract_youtube_video_id(url)}
    if not found:
        return set()
    found -= set((await db.scalars(select(LabVideoTrack.lab_id).where(LabVideoTrack.lab_id.in_(found)))).all())
    found -= set(
        (await db.scalars(
            select(VideoPipelineLab.lab_id).where(
                VideoPipelineLab.lab_id.in_(found),
                or_(VideoPipelineLab.upload_id.is_not(None), VideoPipelineLab.attached_at.is_not(None)),
            )
        )).all()
    )
    return found
