"""The AI course studio inside the course editor (Phase 8b,
docs/course-studio.md "Course editor integration (8b)"): a lesson's AI state,
Write with AI / Improve / Make video on one lesson, Fill empty lessons, and
Add section with AI. Admin only. As in course_studio.py, these routes only
change state; the background worker does the AI work.

Each lesson keeps one AI item, reused for every action on it (so its script,
scene plan and video stay together). New items go into one hidden "editor"
job per course."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.routes.course_studio import _conflict, _detail
from app.core.deps import require_role
from app.core.rich_text import clean_rich_html
from app.database import get_db
from app.models.course import Course, Lesson, Section, SectionLesson
from app.models.course_studio import (
    AIUsageLog,
    CourseGenItem,
    CourseGenJob,
    CourseStudioSettings,
)
from app.models.user import Role, User
from app.schemas.course_studio import (
    CourseAIActive,
    CourseAIEstimate,
    CourseAIOut,
    FillEmptyIn,
    FillEmptyOut,
    JobDetail,
    LessonAI,
    LessonAIAction,
    ProposalOut,
    SectionJobCreate,
    SectionJobOut,
)
from app.services.course_studio import render
from app.services.course_studio.html import markdown_to_html
from app.services.course_studio.pipeline import (
    course_curriculum,
    estimate_mode_inr,
    improve_problem,
    lesson_is_empty,
    lesson_text,
    split_proposal,
    steps_for,
)
from app.services.course_studio.settings import get_studio_settings

router = APIRouter(prefix="/api/admin/course-studio", tags=["course-studio"])
Admin = Depends(require_role(Role.ADMIN))

ACTIVE_STATUSES = ("outlining", "building", "paused")
# Jobs whose items the worker will never run again: an action on one of
# their lessons moves the item into the course's editor job.
STOPPED_STATUSES = ("cancelled", "failed", "outlining", "outline_ready")
ACTION_MODES = {"write": "fill", "improve": "improve", "video": "video"}
MODE_NAMES = {"create": "writing", "fill": "writing", "video": "a video", "improve": "an improvement"}


def _lesson_ai(it: CourseGenItem, job: CourseGenJob | None = None) -> LessonAI:
    """With its job: queued work in a stopped job (one cancelled mid-build)
    will never run, so it reads as "stopped" and the lesson isn't locked;
    `paused` is the job's pause kind ("admin" or "limit") while paused."""
    status = it.status
    if job is not None and job.status in STOPPED_STATUSES and status in ("queued", "running"):
        status = "stopped"
    paused = (job.pause_kind or "limit") if job is not None and job.status == "paused" else None
    return LessonAI(
        item_id=it.id, job_id=it.job_id, kind=it.kind, mode=it.mode, status=status, paused=paused,
        step=it.step, error=it.error,
        render_status=it.render_status, render_error=it.render_error, render_run_url=it.render_run_url,
        video_seconds=it.video_seconds, has_proposal=bool(it.proposal_md), cost_inr=float(it.cost_inr or 0),
        updated_at=it.updated_at,
    )


async def _studio_on(db: AsyncSession) -> CourseStudioSettings:
    s = await get_studio_settings(db)
    if not s.enabled:
        raise _conflict("The AI course studio is switched off. Turn it on in Settings → AI course studio.")
    return s


async def _course(db: AsyncSession, course_id: UUID, *, lock: bool = False) -> Course:
    """The course; with lock=True its row stays locked until the commit, so
    AI actions on one course (item reuse, the editor job) never race."""
    query = select(Course).where(Course.id == course_id)
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    course = await db.scalar(query)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return course


async def _course_lesson(db: AsyncSession, course_id: UUID, lesson_id: UUID) -> Lesson:
    in_course = await db.scalar(
        select(SectionLesson.id)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(SectionLesson.lesson_id == lesson_id, Section.course_id == course_id)
        .limit(1)
    )
    lesson = await db.get(Lesson, lesson_id) if in_course else None
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found in this course")
    return lesson


async def _lesson_item(db: AsyncSession, course_id: UUID, lesson_id: UUID, *, lock: bool = False) -> CourseGenItem | None:
    """The lesson's one AI item: the most recent with this lesson_id in any
    job of the course."""
    query = (
        select(CourseGenItem)
        .join(CourseGenJob, CourseGenJob.id == CourseGenItem.job_id)
        .where(CourseGenItem.lesson_id == lesson_id, CourseGenJob.course_id == course_id)
        .order_by(CourseGenItem.created_at.desc())
        .limit(1)
    )
    if lock:
        query = query.with_for_update(of=CourseGenItem).execution_options(populate_existing=True)
    return await db.scalar(query)


async def _editor_job(db: AsyncSession, course: Course, admin: User) -> CourseGenJob:
    """The course's editor job (created already approved). A cancelled one
    is left alone (its queued items stay stopped) and a fresh one is made.
    Call with the course row locked."""
    job = await db.scalar(
        select(CourseGenJob)
        .where(CourseGenJob.course_id == course.id, CourseGenJob.kind == "editor", CourseGenJob.status != "cancelled")
        .order_by(CourseGenJob.created_at.desc())
        .limit(1)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if job is None:
        job = CourseGenJob(
            kind="editor", topic=course.title[:200], course_id=course.id, status="done",
            approved_at=datetime.now(timezone.utc), created_by=admin.id, target_lessons=0,
        )
        db.add(job)
        await db.flush()
    return job


def _check_not_paused(job: CourseGenJob) -> None:
    if job.status == "paused" and job.pause_kind == "admin":
        raise _conflict("AI work on this course is paused; resume it first.")


def _activate(job: CourseGenJob) -> None:
    """New work queued in a job: it is building again (the row is always
    written, so a finish_jobs racing this commit can't leave it done). A job
    paused by a spend stop stays paused and resumes by itself. For the
    editor job approved_at marks the start of this batch, so the progress
    banner counts only its items."""
    if job.status == "paused":
        return
    now = datetime.now(timezone.utc)
    if job.status != "building" and job.kind == "editor":
        job.approved_at = now
    job.status = "building"
    job.error = None
    job.updated_at = now


async def _next_position(db: AsyncSession, job: CourseGenJob) -> int:
    last = await db.scalar(select(func.max(CourseGenItem.position)).where(CourseGenItem.job_id == job.id))
    return (last + 1) if last is not None else 0


async def _start(
    db: AsyncSession, course: Course, lesson: Lesson, mode: str, feedback: str | None, admin: User
) -> CourseGenItem:
    """Queues `mode` on the lesson's item (creating it in the editor job if
    there is none). Raises 409 with a readable reason when not allowed;
    every check comes before any change. Call with the course row locked;
    the caller commits."""
    item = await _lesson_item(db, course.id, lesson.id, lock=True)
    feedback = (feedback or "").strip() or None
    job = None
    if item is not None:
        if item.status == "running":
            raise _conflict("AI is working on this lesson right now. Try again when the current step finishes.")
        job = await db.scalar(
            select(CourseGenJob).where(CourseGenJob.id == item.job_id).with_for_update()
            .execution_options(populate_existing=True)
        )
        stopped = job.status in STOPPED_STATUSES  # its queued work will never run
        if item.status == "queued" and not stopped:
            if item.mode != mode:
                raise _conflict(
                    f"This lesson is already queued for {MODE_NAMES.get(item.mode, item.mode)}. Wait for it to finish."
                )
            _check_not_paused(job)
            if feedback:
                item.feedback = feedback
            return item  # already queued for this
    if mode == "fill" and not lesson_is_empty(lesson):
        raise _conflict("This lesson already has content. Use Improve to change it.")
    if mode == "video" and not lesson_text(lesson).strip():
        raise _conflict("This lesson has no text yet. Use Write with AI first.")
    if mode == "improve":
        problem = improve_problem(lesson)
        if problem:
            raise _conflict(problem)
    if mode == "video" and item is not None:
        if item.kind == "lab":
            raise _conflict("Labs don't get a video.")
        if render.render_in_flight(item):
            raise _conflict("This lesson's video is being rendered. Wait for it to finish.")
    move = item is None or job.status in STOPPED_STATUSES
    if move and item is not None and render.render_in_flight(item):
        # A render in flight finds its blobs by the item's job, so it stays put.
        raise _conflict("This lesson's video is being rendered. Wait for it to finish.")
    if move:
        job = await _editor_job(db, course, admin)
    _check_not_paused(job)

    if item is None:
        item = CourseGenItem(
            job_id=job.id, section_index=0, position=await _next_position(db, job), kind="lesson",
            title=lesson.title[:255], goals=[], lesson_id=lesson.id,
        )
        db.add(item)
    elif move:
        item.job_id = job.id
        item.section_index = 0
        item.position = await _next_position(db, job)
    _activate(job)
    item.mode = mode
    item.step = steps_for(item.kind, mode)[0]
    item.status = "queued"
    item.attempts = 0
    item.error = None
    item.feedback = feedback
    if mode == "improve":
        item.proposal_md = None
    await db.flush()
    return item


# --- Read ---


@router.get("/courses/{course_id}/ai", response_model=CourseAIOut)
async def course_ai(course_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> CourseAIOut:
    s = await get_studio_settings(db)
    course = await _course(db, course_id)
    rows = (
        await db.execute(
            select(CourseGenItem, CourseGenJob)
            .join(CourseGenJob, CourseGenJob.id == CourseGenItem.job_id)
            .where(CourseGenJob.course_id == course.id, CourseGenItem.lesson_id.is_not(None))
            .order_by(CourseGenItem.created_at)
        )
    ).all()
    lessons = {str(it.lesson_id): _lesson_ai(it, job) for it, job in rows}  # the latest per lesson wins

    jobs = list(
        await db.scalars(
            select(CourseGenJob)
            .where(CourseGenJob.course_id == course.id, CourseGenJob.status.in_(ACTIVE_STATUSES))
            .order_by(CourseGenJob.created_at)
        )
    )
    total = done = failed = running = 0
    cost = 0.0
    for job in jobs:
        job_items = list(await db.scalars(select(CourseGenItem).where(CourseGenItem.job_id == job.id)))
        if job.kind == "editor" and job.approved_at is not None:
            # The editor job lives on: count only this batch's items and spend.
            job_items = [
                i for i in job_items if i.status in ("queued", "running") or i.updated_at >= job.approved_at
            ]
            spent = await db.scalar(
                select(func.coalesce(func.sum(AIUsageLog.cost_inr), 0)).where(
                    AIUsageLog.job_id == job.id, AIUsageLog.created_at >= job.approved_at
                )
            )
            cost += float(spent or 0)
        else:
            cost += float(job.cost_inr or 0)
        total += len(job_items)
        done += sum(1 for i in job_items if i.status == "done")
        failed += sum(1 for i in job_items if i.status == "failed")
        running += sum(1 for i in job_items if i.status == "running")
    paused = next((j.pause_reason for j in jobs if j.status == "paused"), None)

    section_jobs = list(
        await db.scalars(
            select(CourseGenJob)
            .where(
                CourseGenJob.course_id == course.id, CourseGenJob.kind == "section",
                CourseGenJob.status.not_in(("done", "cancelled")),
            )
            .order_by(CourseGenJob.created_at)
        )
    )
    empty = [ls.id for _, lessons_ in await course_curriculum(db, course.id) for ls in lessons_ if lesson_is_empty(ls)]
    return CourseAIOut(
        enabled=s.enabled,
        render_enabled=render.render_problem(s) is None,
        lessons=lessons,
        active=CourseAIActive(
            items_total=total, items_done=done, items_failed=failed, items_running=running, cost_inr=round(cost, 4),
            paused_reason=paused, job_ids=[j.id for j in jobs],
        ),
        section_jobs=[
            SectionJobOut(
                id=j.id, status=j.status, brief=j.notes or j.topic, outline=j.outline, error=j.error,
                cost_inr=float(j.cost_inr or 0),
            )
            for j in section_jobs
        ],
        empty_lesson_ids=list(dict.fromkeys(empty)),
        estimate_inr=CourseAIEstimate(
            fill_per_lesson=estimate_mode_inr(s, "fill"),
            video_per_lesson=estimate_mode_inr(s, "video"),
            improve_per_lesson=estimate_mode_inr(s, "improve"),
        ),
    )


# --- One lesson ---


@router.post("/courses/{course_id}/lessons/{lesson_id}/ai", response_model=LessonAI)
async def lesson_action(
    course_id: UUID, lesson_id: UUID, payload: LessonAIAction, admin: User = Admin, db: AsyncSession = Depends(get_db)
) -> LessonAI:
    """write = Write with AI (fill an empty lesson), improve = a proposal,
    video = a narration script from the lesson's text, then the render."""
    await _studio_on(db)
    course = await _course(db, course_id, lock=True)
    lesson = await _course_lesson(db, course.id, lesson_id)
    item = await _start(db, course, lesson, ACTION_MODES[payload.action], payload.feedback, admin)
    await db.commit()
    await db.refresh(item)
    return _lesson_ai(item)


async def _proposal_item(db: AsyncSession, course_id: UUID, lesson_id: UUID, *, lock: bool = False) -> tuple[Lesson, CourseGenItem]:
    lesson = await _course_lesson(db, course_id, lesson_id)
    item = await _lesson_item(db, course_id, lesson_id, lock=lock)
    if item is None or not item.proposal_md:
        raise HTTPException(status_code=404, detail="There's no AI proposal for this lesson.")
    return lesson, item


@router.get("/courses/{course_id}/lessons/{lesson_id}/ai/proposal", response_model=ProposalOut)
async def get_proposal(course_id: UUID, lesson_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> ProposalOut:
    lesson, item = await _proposal_item(db, course_id, lesson_id)
    body, notes = split_proposal(item.proposal_md)
    return ProposalOut(html=markdown_to_html(body), current_html=clean_rich_html(lesson.body_content or "") or "", notes=notes)


@router.post("/courses/{course_id}/lessons/{lesson_id}/ai/proposal/keep", response_model=LessonAI)
async def keep_proposal(course_id: UUID, lesson_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> LessonAI:
    """Writes the proposal into the lesson, as sanitised HTML."""
    await _course(db, course_id, lock=True)
    lesson, item = await _proposal_item(db, course_id, lesson_id, lock=True)
    body, _notes = split_proposal(item.proposal_md)
    lesson.body_content = markdown_to_html(body)
    item.proposal_md = None
    await db.commit()
    await db.refresh(item)
    return _lesson_ai(item)


@router.post("/courses/{course_id}/lessons/{lesson_id}/ai/proposal/discard", response_model=LessonAI)
async def discard_proposal(course_id: UUID, lesson_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> LessonAI:
    await _course(db, course_id, lock=True)
    _lesson, item = await _proposal_item(db, course_id, lesson_id, lock=True)
    item.proposal_md = None
    await db.commit()
    await db.refresh(item)
    return _lesson_ai(item)


# --- Whole course ---


@router.post("/courses/{course_id}/ai/fill-empty", response_model=FillEmptyOut)
async def fill_empty(
    course_id: UUID, payload: FillEmptyIn | None = None, admin: User = Admin, db: AsyncSession = Depends(get_db)
) -> FillEmptyOut:
    """Queues Write with AI on up to `limit` empty lessons (no video, almost
    no text), in course order, skipping those with AI work on the way.
    `remaining` is how many empty lessons are still left unqueued."""
    await _studio_on(db)
    limit = payload.limit if payload else FillEmptyIn().limit
    course = await _course(db, course_id, lock=True)
    paused = await db.scalar(
        select(CourseGenJob.id).where(
            CourseGenJob.course_id == course.id, CourseGenJob.kind == "editor",
            CourseGenJob.status == "paused", CourseGenJob.pause_kind == "admin",
        ).limit(1)
    )
    if paused:
        raise _conflict("AI work on this course is paused; resume it first.")
    queued: list[UUID] = []
    remaining = 0
    seen: set[UUID] = set()
    for _, lessons in await course_curriculum(db, course.id):
        for lesson in lessons:
            if lesson.id in seen or not lesson_is_empty(lesson):
                continue
            seen.add(lesson.id)
            item = await _lesson_item(db, course.id, lesson.id)
            if item is not None and item.status == "running":
                continue  # already has work on the way
            if item is not None and item.status == "queued":
                job_status = await db.scalar(select(CourseGenJob.status).where(CourseGenJob.id == item.job_id))
                if job_status not in STOPPED_STATUSES:
                    continue
            if len(queued) >= limit:
                remaining += 1
                continue
            try:
                await _start(db, course, lesson, "fill", None, admin)
            except HTTPException:
                remaining += 1  # e.g. its video is still rendering
                continue
            queued.append(lesson.id)
    await db.commit()
    return FillEmptyOut(queued=len(queued), lesson_ids=queued, remaining=remaining)


@router.post("/courses/{course_id}/ai/sections", response_model=JobDetail, status_code=201)
async def add_section(
    course_id: UUID, payload: SectionJobCreate, admin: User = Admin, db: AsyncSession = Depends(get_db)
) -> JobDetail:
    """Add section with AI: outline one section (edited and approved with the
    usual /jobs/{id} routes). Works on published courses too: the section
    and its lessons appear only as each lesson is written."""
    await _studio_on(db)
    course = await _course(db, course_id)
    job = CourseGenJob(
        kind="section", topic=payload.brief[:200], notes=payload.brief, course_id=course.id,
        target_lessons=payload.lessons, target_minutes=payload.minutes or 8, include_lab=payload.include_lab,
        status="outlining", created_by=admin.id,
    )
    db.add(job)
    await db.commit()
    return await _detail(db, job)
