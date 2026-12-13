"""Admin > Courses > New course with AI (docs/course-studio.md): studio
settings, spend, generation jobs and their items, video renders. The work
itself runs in the background worker (app/services/course_studio/worker.py);
these routes only change state the worker picks up."""

from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import encrypt_secret
from app.core.deps import require_role
from app.database import get_db
from app.models.ai_provider import AIProvider
from app.models.course import Course, CourseStatus
from app.models.course_studio import AIUsageLog, CourseGenItem, CourseGenJob, CourseStudioSettings
from app.models.user import Role, User
from app.schemas.course_studio import (
    FeedbackIn,
    ItemDetail,
    ItemSummary,
    JobCreate,
    JobDetail,
    JobListItem,
    OutlineUpdate,
    PipelineTokenOut,
    RenderRequest,
    RenderSecretOut,
    StudioSettingsRead,
    StudioSettingsWrite,
    UsageByModel,
    UsageOut,
    UsageRecent,
)
from app.schemas.video_pipeline import AdminPipelineStatus, PipelineCourse
from app.services import video_pipeline
from app.services.course_studio import render
from app.services.course_studio.costs import current_spend
from app.services.course_studio.outputs import Outline, StepError, parse
from app.services.course_studio.pipeline import approve_job, check_section_outline, steps_for
from app.services.course_studio.settings import get_studio_settings, studio_provider_row
from app.services.ai_providers import active_provider

router = APIRouter(prefix="/api/admin/course-studio", tags=["course-studio"])
Admin = Depends(require_role(Role.ADMIN))


def _conflict(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)


# --- Settings ---


async def _settings_read(db: AsyncSession, s: CourseStudioSettings) -> StudioSettingsRead:
    row = await studio_provider_row(db, s)
    if row is not None:
        provider_name = row.name
    else:
        active = await active_provider(db)
        provider_name = active.name if active else None
    return StudioSettingsRead(
        enabled=s.enabled, provider_id=s.provider_id, provider_name=provider_name,
        main_model=s.main_model, light_model=s.light_model,
        period_cap_inr=float(s.period_cap_inr), daily_cap_inr=float(s.daily_cap_inr),
        billing_day=s.billing_day, usd_inr=float(s.usd_inr),
        prices={m: {k: float(v) for k, v in (p or {}).items()} for m, p in (s.prices or {}).items()},
        brand_name=s.brand_name, style_notes=s.style_notes,
        render_repo=s.render_repo, render_workflow=s.render_workflow, render_enabled=s.render_enabled,
        has_github_token=bool(s.encrypted_github_token), has_render_secret=bool(s.encrypted_render_secret),
        has_pipeline_token=bool(s.pipeline_token_hash), pipeline_token_hint=s.pipeline_token_hint if s.pipeline_token_hash else None,
        pipeline_course_ids=video_pipeline.priority_ids(s),
    )


@router.get("/settings", response_model=StudioSettingsRead)
async def get_settings_(_: User = Admin, db: AsyncSession = Depends(get_db)) -> StudioSettingsRead:
    return await _settings_read(db, await get_studio_settings(db))


@router.put("/settings", response_model=StudioSettingsRead)
async def put_settings(payload: StudioSettingsWrite, _: User = Admin, db: AsyncSession = Depends(get_db)) -> StudioSettingsRead:
    s = await get_studio_settings(db)
    if payload.provider_id is not None and await db.get(AIProvider, payload.provider_id) is None:
        raise HTTPException(status_code=422, detail="That AI connection no longer exists.")
    if payload.pipeline_course_ids is not None:
        ids = list(dict.fromkeys(payload.pipeline_course_ids))
        found = set(await db.scalars(select(Course.id).where(Course.id.in_(ids)))) if ids else set()
        if len(found) != len(ids):
            raise HTTPException(status_code=422, detail="One of the video pipeline priority courses no longer exists.")
        s.pipeline_course_ids = [str(i) for i in ids]
    s.enabled = payload.enabled
    s.provider_id = payload.provider_id
    s.main_model = payload.main_model
    s.light_model = payload.light_model
    s.period_cap_inr = Decimal(str(payload.period_cap_inr))
    s.daily_cap_inr = Decimal(str(payload.daily_cap_inr))
    s.billing_day = payload.billing_day
    s.usd_inr = Decimal(str(payload.usd_inr))
    s.prices = {m.strip(): p.model_dump(by_alias=True) for m, p in payload.prices.items() if m.strip()}
    s.brand_name = payload.brand_name
    s.style_notes = (payload.style_notes or "").strip() or None
    s.render_repo = payload.render_repo.strip()
    s.render_workflow = payload.render_workflow.strip()
    s.render_enabled = payload.render_enabled
    if payload.github_token is not None:
        token = payload.github_token.strip()
        s.encrypted_github_token = encrypt_secret(token) if token else None
    await db.commit()
    return await _settings_read(db, s)


@router.post("/settings/render-secret", response_model=RenderSecretOut)
async def new_render_secret(_: User = Admin, db: AsyncSession = Depends(get_db)) -> RenderSecretOut:
    """A new shared secret, shown once (paste it as RENDER_SHARED_SECRET in
    the renderer repository). Replaces the old one straight away."""
    s = await get_studio_settings(db)
    secret = render.new_render_secret()
    s.encrypted_render_secret = encrypt_secret(secret)
    await db.commit()
    return RenderSecretOut(secret=secret)


# --- Video pipeline (Phase 8d) ---


@router.post("/pipeline-token", response_model=PipelineTokenOut)
async def new_pipeline_token(_: User = Admin, db: AsyncSession = Depends(get_db)) -> PipelineTokenOut:
    """A new video pipeline token, shown once. Only its sha256 is kept; the
    old token stops working straight away."""
    s = await get_studio_settings(db)
    token = video_pipeline.new_token()
    s.pipeline_token_hash = video_pipeline.hash_token(token)
    s.pipeline_token_hint = token[-4:]
    await db.commit()
    return PipelineTokenOut(token=token)


@router.delete("/pipeline-token", status_code=204)
async def revoke_pipeline_token(_: User = Admin, db: AsyncSession = Depends(get_db)) -> None:
    s = await get_studio_settings(db)
    s.pipeline_token_hash = None
    s.pipeline_token_hint = None
    await db.commit()


@router.get("/pipeline-status", response_model=AdminPipelineStatus)
async def pipeline_status(_: User = Admin, db: AsyncSession = Depends(get_db)) -> AdminPipelineStatus:
    counts, courses = await video_pipeline.status_counts(db, await get_studio_settings(db))
    return AdminPipelineStatus(**counts, courses=[PipelineCourse(**c) for c in courses])


# --- Usage ---


@router.get("/usage", response_model=UsageOut)
async def usage(_: User = Admin, db: AsyncSession = Depends(get_db)) -> UsageOut:
    s = await get_studio_settings(db)
    spend = await current_spend(db, s, datetime.now(timezone.utc))
    in_period = (AIUsageLog.created_at >= spend.period_start, AIUsageLog.created_at < spend.period_end)
    rows = (
        await db.execute(
            select(
                AIUsageLog.model, func.count(), func.sum(AIUsageLog.input_tokens),
                func.sum(AIUsageLog.output_tokens), func.sum(AIUsageLog.cost_inr),
            ).where(*in_period).group_by(AIUsageLog.model).order_by(func.sum(AIUsageLog.cost_inr).desc())
        )
    ).all()
    recent = await db.scalars(select(AIUsageLog).order_by(AIUsageLog.created_at.desc()).limit(20))
    return UsageOut(
        period_start=spend.period_start, period_end=spend.period_end,
        period_spent_inr=float(spend.period), period_cap_inr=float(s.period_cap_inr),
        today_spent_inr=float(spend.today), daily_cap_inr=float(s.daily_cap_inr),
        by_model=[
            UsageByModel(model=m, calls=c, input_tokens=int(i or 0), output_tokens=int(o or 0), cost_inr=float(cost or 0))
            for m, c, i, o, cost in rows
        ],
        recent=[
            UsageRecent(created_at=r.created_at, purpose=r.purpose, model=r.model, cost_inr=float(r.cost_inr), job_id=r.job_id)
            for r in recent
        ],
    )


# --- Jobs ---


async def _counts(db: AsyncSession, job_ids: list[UUID]) -> dict[UUID, tuple[int, int, int]]:
    if not job_ids:
        return {}
    rows = (
        await db.execute(
            select(
                CourseGenItem.job_id,
                func.count(),
                func.sum(case((CourseGenItem.status == "done", 1), else_=0)),
                func.sum(case((CourseGenItem.status == "failed", 1), else_=0)),
            ).where(CourseGenItem.job_id.in_(job_ids)).group_by(CourseGenItem.job_id)
        )
    ).all()
    return {j: (int(t), int(d or 0), int(f or 0)) for j, t, d, f in rows}


def _list_fields(job: CourseGenJob, course_title: str | None, counts: tuple[int, int, int]) -> dict:
    return dict(
        id=job.id, kind=job.kind, topic=job.topic, status=job.status, course_id=job.course_id, course_title=course_title,
        items_total=counts[0], items_done=counts[1], items_failed=counts[2], cost_inr=float(job.cost_inr or 0),
        created_at=job.created_at, updated_at=job.updated_at, pause_reason=job.pause_reason, error=job.error,
    )


def _item_summary(it: CourseGenItem) -> dict:
    return dict(
        id=it.id, section_index=it.section_index, position=it.position, kind=it.kind, mode=it.mode, title=it.title,
        step=it.step, status=it.status, attempts=it.attempts, error=it.error, lesson_id=it.lesson_id,
        quiz_id=it.quiz_id, render_status=it.render_status, render_error=it.render_error,
        video_seconds=it.video_seconds, cost_inr=float(it.cost_inr or 0),
        has_script=bool(it.script), has_lab=bool(it.lab_md),
    )


def _item_detail(it: CourseGenItem) -> ItemDetail:
    return ItemDetail(
        **_item_summary(it), goals=it.goals or [], minutes=it.minutes, script=it.script, scene_plan=it.scene_plan,
        body_md=it.body_md, quiz=it.quiz, lab_md=it.lab_md, review_notes=it.review_notes, feedback=it.feedback,
        render_id=it.render_id, render_run_url=it.render_run_url, created_at=it.created_at, updated_at=it.updated_at,
    )


async def _items(db: AsyncSession, job_id: UUID) -> list[CourseGenItem]:
    return list(
        await db.scalars(
            select(CourseGenItem).where(CourseGenItem.job_id == job_id)
            .order_by(CourseGenItem.section_index, CourseGenItem.position)
        )
    )


async def _detail(db: AsyncSession, job: CourseGenJob) -> JobDetail:
    await db.refresh(job)
    items = await _items(db, job.id)
    counts = (
        len(items), sum(1 for i in items if i.status == "done"), sum(1 for i in items if i.status == "failed")
    )
    course_title = await db.scalar(select(Course.title).where(Course.id == job.course_id)) if job.course_id else None
    return JobDetail(
        **_list_fields(job, course_title, counts), audience=job.audience, level=job.level,
        target_lessons=job.target_lessons, target_minutes=job.target_minutes, notes=job.notes, outline=job.outline,
        items=[ItemSummary(**_item_summary(i)) for i in items],
    )


# Lessons are added empty and filled one by one, so learners must not see them yet.
_DRAFT_ONLY = "Lessons can only be added to a draft course. Unpublish it first, or create a new course."


async def _job(db: AsyncSession, job_id: UUID, *, lock: bool = False) -> CourseGenJob:
    """The job; with lock=True its row stays locked until the commit, so two
    clicks (or tabs) can't both pass a status check and act twice."""
    if lock:
        job = await db.scalar(
            select(CourseGenJob)
            .where(CourseGenJob.id == job_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    else:
        job = await db.get(CourseGenJob, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


async def _item(db: AsyncSession, job: CourseGenJob, item_id: UUID) -> CourseGenItem:
    item = await db.get(CourseGenItem, item_id)
    if item is None or item.job_id != job.id:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.get("/jobs", response_model=list[JobListItem])
async def list_jobs(_: User = Admin, db: AsyncSession = Depends(get_db)) -> list[JobListItem]:
    rows = (
        await db.execute(
            select(CourseGenJob, Course.title)
            .outerjoin(Course, Course.id == CourseGenJob.course_id)
            .order_by(CourseGenJob.created_at.desc())
            .limit(200)
        )
    ).all()
    counts = await _counts(db, [job.id for job, _ in rows])
    return [JobListItem(**_list_fields(job, title, counts.get(job.id, (0, 0, 0)))) for job, title in rows]


@router.post("/jobs", response_model=JobDetail, status_code=201)
async def create_job(payload: JobCreate, admin: User = Admin, db: AsyncSession = Depends(get_db)) -> JobDetail:
    if payload.course_id is not None:
        target = await db.get(Course, payload.course_id)
        if target is None:
            raise HTTPException(status_code=404, detail="Course not found")
        if target.status != CourseStatus.DRAFT:
            raise _conflict(_DRAFT_ONLY)
    job = CourseGenJob(
        topic=payload.topic, audience=(payload.audience or "").strip() or None, level=payload.level,
        target_lessons=payload.target_lessons, target_minutes=payload.target_minutes,
        notes=(payload.notes or "").strip() or None, course_id=payload.course_id, status="outlining",
        created_by=admin.id,
    )
    db.add(job)
    await db.commit()
    return await _detail(db, job)


@router.get("/jobs/{job_id}", response_model=JobDetail)
async def get_job(job_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> JobDetail:
    return await _detail(db, await _job(db, job_id))


@router.put("/jobs/{job_id}/outline", response_model=JobDetail)
async def update_outline(job_id: UUID, payload: OutlineUpdate, _: User = Admin, db: AsyncSession = Depends(get_db)) -> JobDetail:
    job = await _job(db, job_id, lock=True)
    if job.status != "outline_ready":
        raise _conflict("The outline can only be edited before it is approved.")
    try:
        outline = parse(Outline, payload.outline, "outline")
        if job.kind == "section":
            outline = check_section_outline(outline)
    except StepError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    job.outline = outline.model_dump()
    await db.commit()
    return await _detail(db, job)


@router.post("/jobs/{job_id}/regenerate-outline", response_model=JobDetail)
async def regenerate_outline(
    job_id: UUID, payload: FeedbackIn | None = None, _: User = Admin, db: AsyncSession = Depends(get_db)
) -> JobDetail:
    job = await _job(db, job_id, lock=True)
    if not (job.status == "outline_ready" or (job.status == "failed" and job.approved_at is None)):
        raise _conflict("A new outline can only be written before the outline is approved.")
    job.outline_feedback = ((payload.feedback if payload else None) or "").strip() or None
    job.status = "outlining"
    job.attempts = 0
    job.error = None
    await db.commit()
    return await _detail(db, job)


@router.post("/jobs/{job_id}/approve", response_model=JobDetail)
async def approve(job_id: UUID, admin: User = Admin, db: AsyncSession = Depends(get_db)) -> JobDetail:
    job = await _job(db, job_id, lock=True)
    if job.status != "outline_ready" or not job.outline:
        raise _conflict("Only a job with an outline waiting for approval can be approved.")
    try:
        outline = parse(Outline, job.outline, "outline")
        if job.kind == "section":
            check_section_outline(outline)
    except StepError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if job.kind == "section":
        # Any course, published included: lessons appear only once written.
        if job.course_id is None or await db.get(Course, job.course_id) is None:
            raise _conflict("This section's course was deleted.")
    elif job.course_id is not None:
        target = await db.get(Course, job.course_id)
        if target is not None and target.status != CourseStatus.DRAFT:
            raise _conflict(_DRAFT_ONLY)
    await approve_job(db, job, admin)
    return await _detail(db, job)


@router.post("/jobs/{job_id}/pause", response_model=JobDetail)
async def pause(job_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> JobDetail:
    job = await _job(db, job_id, lock=True)
    if job.status not in ("outlining", "building"):
        raise _conflict("Only a job that is writing its outline or building can be paused.")
    job.resume_status = job.status
    job.status = "paused"
    job.pause_kind = "admin"
    job.pause_reason = "Paused by an admin"
    await db.commit()
    return await _detail(db, job)


@router.post("/jobs/{job_id}/resume", response_model=JobDetail)
async def resume(job_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> JobDetail:
    job = await _job(db, job_id, lock=True)
    if job.status != "paused":
        raise _conflict("This job isn't paused.")
    # Still over a spend stop? The worker pauses it again before any call.
    job.status = job.resume_status or ("building" if job.approved_at else "outlining")
    job.pause_reason = job.pause_kind = job.resume_status = None
    await db.commit()
    return await _detail(db, job)


@router.post("/jobs/{job_id}/cancel", response_model=JobDetail)
async def cancel(job_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> JobDetail:
    job = await _job(db, job_id, lock=True)
    # A done job can be cancelled too (so it can then be deleted); the
    # course and everything already written into it stay.
    if job.status == "cancelled":
        raise _conflict("This job is already cancelled.")
    job.status = "cancelled"
    job.pause_reason = job.pause_kind = job.resume_status = None
    await db.commit()
    return await _detail(db, job)


@router.delete("/jobs/{job_id}", status_code=204)
async def delete_job(job_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> None:
    """Removes the job and its items. A course it created stays (with
    whatever was written into it)."""
    job = await _job(db, job_id, lock=True)
    if job.approved_at is not None and job.status != "cancelled":
        raise _conflict("An approved job can only be deleted after it is cancelled. Its course is never deleted.")
    await db.delete(job)
    await db.commit()


# --- Items ---


@router.get("/jobs/{job_id}/items/{item_id}", response_model=ItemDetail)
async def get_item(job_id: UUID, item_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> ItemDetail:
    return _item_detail(await _item(db, await _job(db, job_id), item_id))


def _reopen_job(job: CourseGenJob) -> None:
    if job.status == "cancelled":
        raise _conflict("This job was cancelled.")
    if job.status == "done":
        job.status = "building"


@router.post("/jobs/{job_id}/items/{item_id}/retry", response_model=ItemDetail)
async def retry_item(job_id: UUID, item_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> ItemDetail:
    job = await _job(db, job_id, lock=True)
    item = await _item(db, job, item_id)
    if item.status != "failed":
        raise _conflict("Only a failed item can be retried.")
    _reopen_job(job)
    item.status = "queued"
    item.attempts = 0
    item.error = None
    await db.commit()
    return _item_detail(item)


@router.post("/jobs/{job_id}/items/{item_id}/regenerate", response_model=ItemDetail)
async def regenerate_item(
    job_id: UUID, item_id: UUID, payload: FeedbackIn | None = None, _: User = Admin, db: AsyncSession = Depends(get_db)
) -> ItemDetail:
    job = await _job(db, job_id, lock=True)
    item = await _item(db, job, item_id)
    if item.status == "running":
        raise _conflict("This item is being written right now. Try again when the current step finishes.")
    _reopen_job(job)
    item.step = steps_for(item.kind, item.mode)[0]
    item.status = "queued"
    item.attempts = 0
    item.error = None
    item.feedback = ((payload.feedback if payload else None) or "").strip() or None
    if item.render_status == "done":
        # The old video stays on the lesson until a new render lands, but no
        # longer matches the new script: flag it, so "Render videos" picks it up.
        item.render_status = "outdated"
    await db.commit()
    return _item_detail(item)


# --- Renders ---


async def _queue_renders(db: AsyncSession, items: list[CourseGenItem]) -> None:
    s = await get_studio_settings(db)
    problem = render.render_problem(s)
    if problem:
        raise _conflict(problem)
    for it in items:
        render.prepare_render(it)
    await db.commit()
    for it in items:
        await render.dispatch_item(s, it)
    await db.commit()


@router.post("/jobs/{job_id}/render", response_model=JobDetail)
async def render_job(
    job_id: UUID, payload: RenderRequest | None = None, _: User = Admin, db: AsyncSession = Depends(get_db)
) -> JobDetail:
    """Renders the chosen lesson items (default: every lesson with a script
    and scene plan that isn't rendered or rendering already)."""
    job = await _job(db, job_id, lock=True)
    items = [i for i in await _items(db, job.id) if render.can_render(i)]
    if payload and payload.item_ids:
        wanted = set(payload.item_ids)
        items = [i for i in items if i.id in wanted]
    else:
        items = [i for i in items if i.render_status != "done"]
    items = [i for i in items if not render.render_in_flight(i)]
    if not items:
        raise _conflict("No lessons are ready to render (each needs a finished script and scene plan).")
    await _queue_renders(db, items)
    return await _detail(db, job)


@router.post("/jobs/{job_id}/items/{item_id}/render", response_model=ItemDetail)
async def render_item(job_id: UUID, item_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> ItemDetail:
    job = await _job(db, job_id, lock=True)
    item = await _item(db, job, item_id)
    if not render.can_render(item):
        raise _conflict("Only a lesson with a finished script and scene plan can be rendered.")
    if render.render_in_flight(item):
        raise _conflict("This lesson's video is already being rendered.")
    await _queue_renders(db, [item])
    return _item_detail(item)
