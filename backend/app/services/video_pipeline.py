"""Phase 8d video pipeline (docs/course-studio.md "Video pipeline (8d)").

An external pipeline (a scheduled Claude session writing scripts, a GitHub
Actions workflow rendering them) works through /api/video-pipeline with its
own token. This module holds the token helpers and the lesson queue: which
lessons still need a video, in what order, and the claim that holds a lesson
for one pipeline run. Nothing here calls an AI model.
"""

import asyncio
import hashlib
import logging
import re
import secrets
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, func, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.course import Course, CourseStatus, Lesson, LessonVideoTrack, Section, SectionLesson
from app.models.course_studio import CourseStudioSettings, VideoPipelineLesson
from app.models.lab import CourseLabAttachment, Lab, LabVideoTrack, VideoPipelineLab
from app.services import storage
from app.services.course_studio.html import html_to_text

log = logging.getLogger(__name__)

TOKEN_PREFIX = "wmp_"
CLAIM_HOLD = timedelta(days=7)
UPLOAD_TTL = timedelta(hours=2)
# How long after attaching its own Blob video the pipeline may still replace it
# (a re-render, or the switch to YouTube). After that the video is the lesson's.
REPLACE_WINDOW = timedelta(days=3)
MAX_OUTLINE_LESSONS = 300
MIN_TEXT_CHARS = 200
MAX_TEXT_CHARS = 30_000
DEFAULT_SITE = "https://webmagicinformatica.com"

# Courses the pipeline works on, in the order it works on them (after the
# admin's priority list).
WORK_STATUSES = (CourseStatus.COMING_SOON, CourseStatus.DRAFT, CourseStatus.PUBLISHED)
_STATUS_RANK = {CourseStatus.COMING_SOON: 0, CourseStatus.DRAFT: 1, CourseStatus.PUBLISHED: 2}
# Courses an outline can be imported into (when they have no sections).
OUTLINE_STATUSES = (CourseStatus.COMING_SOON, CourseStatus.DRAFT)


# --- Token ---


def new_token() -> str:
    return TOKEN_PREFIX + secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def priority_ids(s: CourseStudioSettings) -> list[uuid.UUID]:
    out: list[uuid.UUID] = []
    for raw in s.pipeline_course_ids or []:
        try:
            cid = uuid.UUID(str(raw))
        except ValueError:
            continue
        if cid not in out:
            out.append(cid)
    return out


def site_url() -> str:
    base = (get_settings().frontend_base_url or "").strip().rstrip("/")
    return base or DEFAULT_SITE


def course_url(slug: str) -> str:
    return f"{site_url()}/courses/{slug}"


# --- The lesson queue ---


@dataclass
class _Course:
    id: uuid.UUID
    title: str
    slug: str
    status: CourseStatus
    created_at: datetime
    slots: list["_Slot"] = field(default_factory=list)


@dataclass
class _Slot:
    course: _Course
    lesson_id: uuid.UUID
    title: str
    video_url: str | None
    body_len: int
    section_title: str
    section_index: int
    lesson_index: int
    position: int  # in the course's flattened lesson list


async def _courses(db: AsyncSession, s: CourseStudioSettings, course_id: uuid.UUID | None) -> list[_Course]:
    """Every course the pipeline works on with its lessons in course order,
    the courses in queue order (priority list, then coming soon, draft,
    published, each oldest first)."""
    where = [Course.status.in_(WORK_STATUSES)]
    if course_id is not None:
        where.append(Course.id == course_id)
    courses = {
        c.id: _Course(c.id, c.title, c.slug, c.status, c.created_at)
        for c in (await db.execute(select(Course.id, Course.title, Course.slug, Course.status, Course.created_at).where(*where))).all()
    }
    if not courses:
        return []
    section_rows = (
        await db.execute(
            select(Section.id, Section.course_id, Section.title)
            .where(Section.course_id.in_(list(courses)))
            .order_by(Section.course_id, Section.order, Section.id)
        )
    ).all()
    sections: dict[uuid.UUID, tuple[uuid.UUID, str, int]] = {}
    seen: dict[uuid.UUID, int] = {}
    for sid, cid, title in section_rows:
        seen[cid] = seen.get(cid, 0) + 1
        sections[sid] = (cid, title, seen[cid])
    rows = (
        await db.execute(
            select(
                SectionLesson.section_id, Lesson.id, Lesson.title, Lesson.video_url,
                func.coalesce(func.length(Lesson.body_content), 0),
            )
            .join(Lesson, Lesson.id == SectionLesson.lesson_id)
            .where(SectionLesson.section_id.in_(list(sections)))
            .order_by(SectionLesson.order, Lesson.created_at, Lesson.id)
        )
    ).all() if sections else []
    by_section: dict[uuid.UUID, list] = {}
    for row in rows:
        by_section.setdefault(row[0], []).append(row)
    for sid, (cid, section_title, section_index) in sections.items():  # dict keeps course/section order
        course = courses[cid]
        for li, (_, lid, title, video_url, body_len) in enumerate(by_section.get(sid, []), start=1):
            course.slots.append(
                _Slot(course, lid, title, video_url, int(body_len or 0), section_title, section_index, li, len(course.slots))
            )
    rank = {cid: i for i, cid in enumerate(priority_ids(s))}
    return sorted(
        courses.values(),
        key=lambda c: (rank.get(c.id, len(rank)), _STATUS_RANK[c.status], c.created_at, str(c.id)),
    )


def _has_video(video_url: str | None) -> bool:
    return bool((video_url or "").strip())


async def _claims(db: AsyncSession, lesson_ids: list[uuid.UUID]) -> dict[uuid.UUID, VideoPipelineLesson]:
    if not lesson_ids:
        return {}
    rows = await db.scalars(select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id.in_(lesson_ids)))
    return {r.lesson_id: r for r in rows}


def _claimable(row: VideoPipelineLesson | None, cutoff: datetime) -> bool:
    return row is None or row.status == "released" or row.claimed_at < cutoff


async def _candidates(
    db: AsyncSession, s: CourseStudioSettings, course_id: uuid.UUID | None, now: datetime
) -> tuple[list[_Course], list[_Slot]]:
    """Lessons that look claimable before their text is checked: no video,
    enough HTML to hold 200 characters of text, not held by a claim. Each
    lesson once (its first place in queue order)."""
    courses = await _courses(db, s, course_id)
    cutoff = now - CLAIM_HOLD
    pre: list[_Slot] = []
    seen: set[uuid.UUID] = set()
    for c in courses:
        for slot in c.slots:
            if slot.lesson_id in seen:
                continue
            seen.add(slot.lesson_id)
            if not _has_video(slot.video_url) and slot.body_len >= MIN_TEXT_CHARS:
                pre.append(slot)
    ids = [sl.lesson_id for sl in pre]
    claims = await _claims(db, ids)
    shared = await _linked_elsewhere(db, ids)
    return courses, [
        sl for sl in pre if sl.lesson_id not in shared and _claimable(claims.get(sl.lesson_id), cutoff)
    ]


async def _linked_elsewhere(db: AsyncSession, lesson_ids: list[uuid.UUID]) -> set[uuid.UUID]:
    """Lessons also used in a course the pipeline doesn't work on (e.g.
    archived): a video attached to a lesson shows everywhere it's used."""
    if not lesson_ids:
        return set()
    rows = await db.scalars(
        select(SectionLesson.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .join(Course, Course.id == Section.course_id)
        .where(SectionLesson.lesson_id.in_(lesson_ids), Course.status.not_in(WORK_STATUSES))
    )
    return set(rows)


async def lesson_course_statuses(db: AsyncSession, lesson_id: uuid.UUID) -> set[CourseStatus]:
    rows = await db.scalars(
        select(Course.status)
        .join(Section, Section.course_id == Course.id)
        .join(SectionLesson, SectionLesson.section_id == Section.id)
        .where(SectionLesson.lesson_id == lesson_id)
    )
    return set(rows)


async def lab_course_statuses(db: AsyncSession, lab_id: uuid.UUID) -> set[CourseStatus]:
    """Statuses of the courses a lab is attached to (P9-30)."""
    rows = await db.scalars(
        select(Course.status)
        .join(CourseLabAttachment, CourseLabAttachment.course_id == Course.id)
        .where(CourseLabAttachment.lab_id == lab_id)
    )
    return set(rows)


def recently_attached_lab(row: VideoPipelineLab | None, now: datetime) -> bool:
    """The pipeline attached this lab's own Blob video within REPLACE_WINDOW."""
    return row is not None and row.attached_at is not None and row.attached_at >= now - REPLACE_WINDOW


def in_work_courses(statuses: set[CourseStatus]) -> bool:
    """Used in at least one course the pipeline works on, and in no other."""
    return bool(statuses) and statuses <= set(WORK_STATUSES)


def lab_rerender_claim(row: VideoPipelineLab | None, now: datetime) -> bool:
    """An admin-approved lab re-render window (LV-15, `rerender_video_labs`): the pipeline may replace the lab's own
    Blob video until `rerender_until`. The next attach clears it."""
    return row is not None and row.rerender_until is not None and row.rerender_until > now


async def claim_labs_for_rerender(db: AsyncSession, lab_ids: list[uuid.UUID], *, apply: bool) -> list[tuple[uuid.UUID, str]]:
    """Lets the pipeline replace labs' own videos at any age (LV-15), e.g. a lab re-recorded after its guide changed.

    A lab qualifies only when its current video is its own pipeline Blob upload, it is used only in courses the
    pipeline works on, and no other upload is under way. It gets `rerender_until` 7 days ahead and its upload id is
    cleared; the live video stays until the new one is attached (the attach deletes the old files and clears the
    window). A video someone else set is never touched. Commits only with `apply`."""
    now = datetime.now(timezone.utc)
    out: list[tuple[uuid.UUID, str]] = []
    abandoned: list[str] = []
    for lab_id in lab_ids:
        lab = await db.scalar(select(Lab).where(Lab.id == lab_id).with_for_update().execution_options(populate_existing=True))
        if lab is None:
            out.append((lab_id, "skipped: no such lab"))
            continue
        own = storage.pipeline_lab_video_blob(lab.video_url, lab.id)
        row = await db.scalar(
            select(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab.id).with_for_update()
            .execution_options(populate_existing=True)
        )
        if own is None or row is None or row.attached_at is None:
            out.append((lab_id, "skipped: its video isn't the pipeline's own attached Blob video"))
            continue
        statuses = await lab_course_statuses(db, lab.id)
        if not statuses:
            out.append((lab_id, "skipped: not attached to any course"))
            continue
        if not in_work_courses(statuses):
            out.append((lab_id, "skipped: also used outside coming-soon, draft or published courses"))
            continue
        pending = storage.pipeline_lab_blob_names(lab.id, row.upload_id)[0] if row.upload_id is not None else None
        if pending is not None and pending != own:
            # An upload whose links have expired (UPLOAD_TTL) and was never attached is abandoned: it could never be
            # attached after the 3-day window, so it would block the claim for ever. Its files go with the claim.
            if row.updated_at is not None and row.updated_at >= now - UPLOAD_TTL:
                out.append((lab_id, "skipped: another upload is under way; try again once it is attached"))
                continue
            abandoned += storage.companion_blobs(pending)
        row.rerender_until = now + CLAIM_HOLD
        row.upload_id = None
        row.updated_at = now
        out.append((lab_id, "claimed for 7 days" if apply else "would claim (dry run)"))
    if apply:
        await db.commit()
        if abandoned:
            await delete_unused_blobs(db, abandoned)
    else:
        await db.rollback()
    return out


def live_claim(row: VideoPipelineLesson | None, now: datetime) -> bool:
    return row is not None and row.status == "claimed" and row.claimed_at >= now - CLAIM_HOLD


def youtube_move_claim(lesson: Lesson, row: VideoPipelineLesson | None, now: datetime) -> bool:
    """A live claim from `claim_youtube_lessons` (P8-27) on a lesson that still plays the same YouTube video."""
    from app.services.youtube import extract_youtube_video_id

    return bool(
        live_claim(row, now) and row.youtube_id and extract_youtube_video_id(lesson.video_url or "") == row.youtube_id
    )


def recently_attached_blob(row: VideoPipelineLesson | None, now: datetime) -> bool:
    return (
        row is not None and row.status == "blob" and row.attached_at is not None
        and row.attached_at >= now - REPLACE_WINDOW
    )


async def _texts(db: AsyncSession, lesson_ids: list[uuid.UUID]) -> dict[uuid.UUID, str]:
    if not lesson_ids:
        return {}
    rows = (await db.execute(select(Lesson.id, Lesson.body_content).where(Lesson.id.in_(lesson_ids)))).all()
    return {lid: html_to_text(body).strip()[:MAX_TEXT_CHARS] for lid, body in rows}


def _claimed_out(slot: _Slot, text: str) -> dict:
    c = slot.course
    prev_slot = c.slots[slot.position - 1] if slot.position > 0 else None
    next_slot = c.slots[slot.position + 1] if slot.position + 1 < len(c.slots) else None
    return dict(
        lesson_id=slot.lesson_id, title=slot.title, course_id=c.id, course_title=c.title, course_slug=c.slug,
        course_url=course_url(c.slug), section_title=slot.section_title, section_index=slot.section_index,
        lesson_index=slot.lesson_index, text=text,
        prev_title=prev_slot.title if prev_slot else None, next_title=next_slot.title if next_slot else None,
    )


async def claim_lessons(
    db: AsyncSession, s: CourseStudioSettings, limit: int, course_id: uuid.UUID | None = None
) -> list[dict]:
    """Claims up to `limit` lessons in queue order and commits.

    Safe against concurrent claims: each lesson row is locked with
    FOR UPDATE SKIP LOCKED (a lesson another claim is working on is skipped,
    never waited for), and the claim row is written with an upsert whose
    WHERE re-checks, on the latest committed row, that nobody holds it."""
    now = datetime.now(timezone.utc)
    cutoff = now - CLAIM_HOLD
    _, candidates = await _candidates(db, s, course_id, now)
    out: list[dict] = []
    for start in range(0, len(candidates), 50):
        chunk = candidates[start:start + 50]
        texts = await _texts(db, [sl.lesson_id for sl in chunk])
        for slot in chunk:
            text = texts.get(slot.lesson_id, "")
            if len(text) < MIN_TEXT_CHARS:
                continue
            locked = (
                await db.execute(
                    select(Lesson.id, Lesson.video_url)
                    .where(Lesson.id == slot.lesson_id)
                    .with_for_update(skip_locked=True)
                )
            ).first()
            if locked is None or _has_video(locked.video_url):
                continue
            stmt = pg_insert(VideoPipelineLesson).values(
                lesson_id=slot.lesson_id, claimed_at=now, status="claimed", updated_at=now
            )
            stmt = stmt.on_conflict_do_update(
                index_elements=[VideoPipelineLesson.lesson_id],
                set_={"claimed_at": now, "status": "claimed", "upload_id": None, "youtube_id": None, "updated_at": now},
                where=or_(VideoPipelineLesson.status == "released", VideoPipelineLesson.claimed_at < cutoff),
            ).returning(VideoPipelineLesson.lesson_id)
            if (await db.execute(stmt)).first() is None:
                continue
            out.append(_claimed_out(slot, text))
            if len(out) >= limit:
                break
        if len(out) >= limit:
            break
    await db.commit()
    return out



def rerender_claim(row: VideoPipelineLesson | None, now: datetime) -> bool:
    """A re-render claim (P10-41): the lesson keeps its attached pipeline video (status "blob") and the pipeline may
    replace it until `rerender_until` (7 days). The next attach clears it."""
    return (
        row is not None and row.status == "blob" and row.rerender_until is not None and row.rerender_until > now
    )


async def claim_for_rerender(db: AsyncSession, lesson_ids: list[uuid.UUID], *, apply: bool) -> list[tuple[uuid.UUID, str]]:
    """Lets the pipeline replace lessons' own videos at any age, after their job files changed (P10-41).

    The normal queue never claims a lesson that has a video, and the pipeline may only replace its own Blob video
    for 3 days after attaching it. This is the deliberate way back in: a lesson qualifies only when its current
    video is its own pipeline Blob upload (status "blob"), it is used only in courses the pipeline works on, and no
    other upload is under way. The row stays "blob" (so release, the YouTube switch and the counts work as before);
    it gets `rerender_until` 7 days ahead and its upload id is cleared, so the live video stays until the new one is
    attached (the attach deletes the old files and clears the window). Commits only with `apply`."""
    now = datetime.now(timezone.utc)
    out: list[tuple[uuid.UUID, str]] = []
    for lesson_id in lesson_ids:
        lesson = await db.scalar(
            select(Lesson).where(Lesson.id == lesson_id).with_for_update().execution_options(populate_existing=True)
        )
        if lesson is None:
            out.append((lesson_id, "skipped: no such lesson"))
            continue
        own = storage.pipeline_video_blob(lesson.video_url, lesson.id)
        row = await db.scalar(
            select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == lesson.id).with_for_update()
            .execution_options(populate_existing=True)
        )
        if own is None or row is None or row.status != "blob" or row.attached_at is None:
            out.append((lesson_id, "skipped: its video isn't the pipeline's own attached Blob video"))
            continue
        if not in_work_courses(await lesson_course_statuses(db, lesson.id)):
            out.append((lesson_id, "skipped: also used outside coming-soon, draft or published courses"))
            continue
        if row.upload_id is not None and storage.pipeline_blob_names(lesson.id, row.upload_id)[0] != own:
            out.append((lesson_id, "skipped: another upload is under way; try again once it is attached"))
            continue
        row.rerender_until = now + CLAIM_HOLD
        row.upload_id = None
        row.updated_at = now
        out.append((lesson_id, "claimed for 7 days" if apply else "would claim (dry run)"))
    if apply:
        await db.commit()
    else:
        await db.rollback()
    return out

_YT_ID = re.compile(r"[A-Za-z0-9_-]{11}")


async def claim_youtube_lessons(db: AsyncSession, lesson_ids: list[uuid.UUID], *, apply: bool) -> list[tuple[uuid.UUID, str]]:
    """Lets the pipeline move lessons off YouTube (P8-27): the old dabeer.ai courses are re-rendered from their own
    source and uploaded as Blob videos. A lesson qualifies when its video is a YouTube link, it is used only in
    courses the pipeline works on, and it has no pipeline row or only a released or lapsed claim. It gets a 7-day
    claim with its YouTube id kept on the row (`restore_youtube_lessons` puts it back). The YouTube video stays on the
    lesson until the Blob video is attached. Commits only with `apply`."""
    from app.models.course import VideoProvider
    from app.services.youtube import extract_youtube_video_id

    now = datetime.now(timezone.utc)
    out: list[tuple[uuid.UUID, str]] = []
    for lesson_id in lesson_ids:
        lesson = await db.scalar(
            select(Lesson).where(Lesson.id == lesson_id).with_for_update().execution_options(populate_existing=True)
        )
        if lesson is None:
            out.append((lesson_id, "skipped: no such lesson"))
            continue
        yid = extract_youtube_video_id(lesson.video_url or "")
        if yid is None or not _YT_ID.fullmatch(yid) or lesson.video_provider not in (VideoProvider.YOUTUBE, None):
            out.append((lesson_id, "skipped: its video isn't a YouTube link"))
            continue
        if not in_work_courses(await lesson_course_statuses(db, lesson.id)):
            out.append((lesson_id, "skipped: used in a course the pipeline doesn't work on"))
            continue
        row = await db.scalar(
            select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == lesson.id).with_for_update()
            .execution_options(populate_existing=True)
        )
        if row is not None and not (row.status == "released" or (row.status == "claimed" and (row.youtube_id in (None, yid)))):
            out.append((lesson_id, f"skipped: the pipeline already has it ({row.status})"))
            continue
        if row is None:
            row = VideoPipelineLesson(lesson_id=lesson.id)
            db.add(row)
        row.status = "claimed"
        row.claimed_at = now
        row.upload_id = None
        row.youtube_id = yid
        row.rerender_until = None
        row.updated_at = now
        out.append((lesson_id, "claimed for 7 days" if apply else "would claim (dry run)"))
    if apply:
        await db.commit()
    else:
        await db.rollback()
    return out


async def restore_youtube_lessons(db: AsyncSession, lesson_ids: list[uuid.UUID], *, apply: bool) -> list[tuple[uuid.UUID, str]]:
    """The way back for `claim_youtube_lessons` (P8-27): a lesson whose pipeline row keeps a YouTube id gets that
    YouTube video back, its Blob upload and other-language tracks (if any) are deleted and the row is released.
    Skipped when the lesson's video was changed by anyone else since. Commits only with `apply`."""
    from app.models.course import LessonType, VideoProvider
    from app.services.youtube import extract_youtube_video_id

    out: list[tuple[uuid.UUID, str]] = []
    to_delete: list[str] = []
    for lesson_id in lesson_ids:
        lesson = await db.scalar(
            select(Lesson).where(Lesson.id == lesson_id).with_for_update().execution_options(populate_existing=True)
        )
        row = await db.scalar(
            select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == lesson_id).with_for_update()
            .execution_options(populate_existing=True)
        ) if lesson is not None else None
        if lesson is None or row is None or not row.youtube_id or row.status not in ("claimed", "blob"):
            out.append((lesson_id, "skipped: no saved YouTube video to put back"))
            continue
        own = storage.pipeline_video_blob(lesson.video_url, lesson.id)
        same_yt = extract_youtube_video_id(lesson.video_url or "") == row.youtube_id
        if not ((row.status == "claimed" and same_yt) or (row.status == "blob" and own)):
            # Someone changed the lesson's video since the move started: never overwrite that.
            out.append((lesson_id, "skipped: its video changed since the move; restore it by hand"))
            continue
        url = f"https://www.youtube.com/watch?v={row.youtube_id}"
        for t in list(await db.scalars(select(LessonVideoTrack).where(LessonVideoTrack.lesson_id == lesson.id).with_for_update())):
            # Other-language tracks belong to the Blob video; they must not play next to the YouTube one.
            for b in (storage.pipeline_video_blob(t.video_url, lesson.id) if t.video_url else None,
                      storage.pipeline_blob_names(lesson.id, t.upload_id)[0] if t.upload_id else None):
                if b:
                    to_delete += storage.companion_blobs(b)
            await db.delete(t)
        if own:
            to_delete += storage.companion_blobs(own)
        if row.upload_id is not None:
            to_delete += storage.companion_blobs(storage.pipeline_blob_names(lesson.id, row.upload_id)[0])
        lesson.video_url = url
        lesson.video_provider = VideoProvider.YOUTUBE
        lesson.type = LessonType.VIDEO
        row.status = "released"
        row.upload_id = None
        row.rerender_until = None
        row.updated_at = datetime.now(timezone.utc)
        out.append((lesson_id, "YouTube video back" if apply else "would put the YouTube video back (dry run)"))
    if apply:
        await db.commit()
        if to_delete:
            await delete_unused_blobs(db, list(dict.fromkeys(to_delete)))
    else:
        await db.rollback()
    return out


async def _lab_tracks_note(db: AsyncSession, lab_id: uuid.UUID) -> str:
    langs = list(await db.scalars(
        select(LabVideoTrack.lang).where(LabVideoTrack.lab_id == lab_id, LabVideoTrack.video_url.is_not(None))
        .order_by(LabVideoTrack.lang)
    ))
    return f"; its {', '.join(langs)} video left as is" if langs else ""


async def clear_youtube_lab_videos(db: AsyncSession, lab_ids: list[uuid.UUID], *, apply: bool) -> list[tuple[uuid.UUID, str]]:
    """Takes the old YouTube walkthroughs off labs (P8-40, owner 23 Dec: they carry the old dabeer.ai branding and
    come off the site until they are re-made). A lab whose video is a YouTube link keeps its written guide and its
    duration; its YouTube id is saved on its pipeline row (`restore_youtube_lab_videos` puts it back) and its video
    is cleared, so the pipeline can fill it later like any lab with no video. Other-language tracks are only
    reported. Nothing is deleted from YouTube. Commits only with `apply`."""
    from app.models.lab import LabVideoProvider
    from app.services.youtube import extract_youtube_video_id

    now = datetime.now(timezone.utc)
    out: list[tuple[uuid.UUID, str]] = []
    for lab_id in lab_ids:
        lab = await db.scalar(
            select(Lab).where(Lab.id == lab_id).with_for_update().execution_options(populate_existing=True)
        )
        if lab is None:
            out.append((lab_id, "skipped: no such lab"))
            continue
        if not (lab.video_url or "").strip():
            out.append((lab_id, "skipped: no video"))
            continue
        yid = extract_youtube_video_id(lab.video_url or "")
        if yid is None or not _YT_ID.fullmatch(yid) or lab.video_provider not in (LabVideoProvider.YOUTUBE, None):
            out.append((lab_id, "skipped: its video isn't a YouTube link"))
            continue
        row = await db.scalar(
            select(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab.id).with_for_update()
            .execution_options(populate_existing=True)
        )
        if row is not None and row.youtube_id not in (None, yid):
            # Never lose the YouTube id saved by an earlier clear.
            out.append((lab_id, "skipped: another YouTube video is saved for it already; clear it by hand"))
            continue
        if row is None:
            row = VideoPipelineLab(lab_id=lab.id)
            db.add(row)
        row.youtube_id = yid
        row.updated_at = now
        lab.video_url = None
        lab.video_provider = None
        note = await _lab_tracks_note(db, lab.id)
        out.append((lab_id, ("cleared (YouTube id kept)" if apply else "would clear (dry run)") + note))
    if apply:
        await db.commit()
    else:
        await db.rollback()
    return out


async def restore_youtube_lab_videos(db: AsyncSession, lab_ids: list[uuid.UUID], *, apply: bool) -> list[tuple[uuid.UUID, str]]:
    """The way back for `clear_youtube_lab_videos` (P8-40): a lab with a saved YouTube id and still no video plays
    that YouTube video again. A lab that has a video now (a re-made one, or set by hand) is never overwritten. The id
    stays on the row. Commits only with `apply`."""
    from app.models.lab import LabVideoProvider

    now = datetime.now(timezone.utc)
    out: list[tuple[uuid.UUID, str]] = []
    for lab_id in lab_ids:
        lab = await db.scalar(
            select(Lab).where(Lab.id == lab_id).with_for_update().execution_options(populate_existing=True)
        )
        row = await db.scalar(
            select(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab_id).with_for_update()
            .execution_options(populate_existing=True)
        ) if lab is not None else None
        if lab is None or row is None or not row.youtube_id:
            out.append((lab_id, "skipped: nothing to restore"))
            continue
        if (lab.video_url or "").strip():
            out.append((lab_id, "skipped: it has a video now; restore by hand"))
            continue
        lab.video_url = f"https://www.youtube.com/watch?v={row.youtube_id}"
        lab.video_provider = LabVideoProvider.YOUTUBE
        row.updated_at = now
        out.append((lab_id, "YouTube video back" if apply else "would put the YouTube video back (dry run)"))
    if apply:
        await db.commit()
    else:
        await db.rollback()
    return out


async def remaining_by_course(db: AsyncSession, s: CourseStudioSettings) -> tuple[list[_Course], dict[uuid.UUID, int]]:
    """Lessons still waiting for a video (claimable now), per course."""
    now = datetime.now(timezone.utc)
    courses, candidates = await _candidates(db, s, None, now)
    texts = await _texts(db, [sl.lesson_id for sl in candidates])
    counts: dict[uuid.UUID, int] = {c.id: 0 for c in courses}
    for sl in candidates:
        if len(texts.get(sl.lesson_id, "")) >= MIN_TEXT_CHARS:
            counts[sl.course.id] += 1
    return courses, counts


def empty_courses_query():
    has_section = select(Section.id).where(Section.course_id == Course.id).exists()
    return select(Course).where(Course.status.in_(OUTLINE_STATUSES), ~has_section)


async def status_counts(db: AsyncSession, s: CourseStudioSettings) -> tuple[dict, list[dict]]:
    """The /status numbers, plus each course's remaining count for the admin."""
    cutoff = datetime.now(timezone.utc) - CLAIM_HOLD
    claimed = await db.scalar(
        select(func.count()).select_from(VideoPipelineLesson).where(
            and_(VideoPipelineLesson.status == "claimed", VideoPipelineLesson.claimed_at >= cutoff)
        )
    )
    by_status = dict(
        (await db.execute(
            select(VideoPipelineLesson.status, func.count()).group_by(VideoPipelineLesson.status)
        )).all()
    )
    empty = await db.scalar(select(func.count()).select_from(empty_courses_query().subquery()))
    courses, remaining = await remaining_by_course(db, s)
    counts = dict(
        claimed=int(claimed or 0), attached_blob=int(by_status.get("blob", 0)),
        attached_youtube=int(by_status.get("youtube", 0)), remaining_lessons=sum(remaining.values()),
        empty_courses=int(empty or 0),
    )
    course_rows = [
        dict(id=c.id, title=c.title, status=c.status.value, remaining_lessons=remaining.get(c.id, 0)) for c in courses
    ]
    return counts, course_rows


# --- Blob clean-up ---


async def delete_unused_blobs(db: AsyncSession, names: list[str]) -> None:
    """Deletes pipeline blobs after the commit. Skips any file whose video a
    lesson, a lab or a language track of either still points at; a missing
    blob (or any storage error) never undoes the request."""
    from azure.core.exceptions import ResourceNotFoundError

    for name in dict.fromkeys(names):
        mp4 = storage.video_blob_of(name)
        try:
            url = storage.blob_public_url(mp4)
        except (KeyError, ValueError):
            return
        if await db.scalar(select(Lesson.id).where(Lesson.video_url == url).limit(1)):
            continue
        if await db.scalar(select(LessonVideoTrack.id).where(LessonVideoTrack.video_url == url).limit(1)):
            continue
        if await db.scalar(select(Lab.id).where(Lab.video_url == url).limit(1)):
            continue
        if await db.scalar(select(LabVideoTrack.id).where(LabVideoTrack.video_url == url).limit(1)):
            continue
        try:
            await asyncio.to_thread(storage.delete_blob, name)
        except ResourceNotFoundError:
            pass
        except Exception as exc:  # noqa: BLE001
            log.warning("video pipeline: couldn't delete blob %s: %s", name, exc)


async def drop_lab_tracks(db: AsyncSession, lab: Lab) -> list[str]:
    """P9-30: removes a lab's other-language tracks (when its English video
    goes or is replaced by a fresh recording, an old Hindi track must never
    play next to it). Returns their blob names; delete them with
    delete_unused_blobs after the commit."""
    rows = list(await db.scalars(select(LabVideoTrack).where(LabVideoTrack.lab_id == lab.id).with_for_update()))
    names: list[str] = []
    for t in rows:
        for url_blob in (
            storage.pipeline_lab_video_blob(t.video_url, lab.id) if t.video_url else None,
            storage.pipeline_lab_blob_names(lab.id, t.upload_id)[0] if t.upload_id else None,
        ):
            if url_blob:
                names += storage.companion_blobs(url_blob)
        await db.delete(t)
    return names
