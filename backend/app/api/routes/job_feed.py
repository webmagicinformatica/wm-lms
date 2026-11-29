"""Admin: companies whose job boards are read daily, the AI-reviewed approval
queue, and feed settings (app/services/job_feed.py)."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.models.job import JobOpportunity, JobStatus
from app.models.job_feed import ATS_KINDS, CANDIDATE_STATUSES, JobCandidate, JobSource
from app.models.user import Role, User
from app.services import job_feed
from app.services.job_assessments import generate_for_job
from app.services.premium_notifications import notify_jobs_published

router = APIRouter(prefix="/api/admin/job-feed", tags=["job-feed"])
Admin = Depends(require_role(Role.ADMIN))


class SourceIn(BaseModel):
    company_name: str = Field(min_length=1, max_length=255)
    ats: str
    board_token: str = Field(min_length=1, max_length=255)
    logo_url: str | None = Field(default=None, max_length=1024)
    is_active: bool = True


class SourcePatch(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=255)
    logo_url: str | None = Field(default=None, max_length=1024)
    is_active: bool | None = None


class SourceOut(BaseModel):
    model_config = {"from_attributes": True}
    id: UUID
    company_name: str
    ats: str
    board_token: str
    board_url: str = ""
    logo_url: str | None
    is_active: bool
    last_fetched_at: datetime | None
    last_error: str | None
    last_total: int
    last_matched: int
    pending: int = 0
    published: int = 0


class CandidateOut(BaseModel):
    model_config = {"from_attributes": True}
    id: UUID
    company_name: str
    title: str
    location: str | None
    is_remote: bool
    department: str | None
    apply_url: str
    posted_at: datetime | None
    first_seen_at: datetime
    closed_at: datetime | None
    status: str
    ai_score: int | None
    ai_summary: str | None
    ai_reason: str | None
    ai_skills: list[str]
    ai_experience_min: int | None
    ai_experience_max: int | None
    ai_employment_type: str | None
    ai_work_mode: str | None
    ai_error: str | None
    job_id: UUID | None
    job_slug: str | None = None


class CandidateDetail(CandidateOut):
    description: str | None


class SettingsIO(BaseModel):
    enabled: bool
    title_keywords: str = Field(max_length=5000)
    locations: str = Field(max_length=5000)
    include_remote: bool
    ai_daily_cap: int = Field(ge=0, le=1000)


class SettingsOut(SettingsIO):
    last_run_at: datetime | None
    last_run_summary: str | None
    counts: dict[str, int]
    reviewed_today: int
    running: bool


def _validate_ats(ats: str) -> str:
    if ats not in ATS_KINDS:
        raise HTTPException(400, f"Board type must be one of: {', '.join(ATS_KINDS)}.")
    return ats


async def _candidate(db: AsyncSession, cid: UUID) -> JobCandidate:
    cand = await db.get(JobCandidate, cid, options=(selectinload(JobCandidate.source),))
    if cand is None:
        raise HTTPException(404, "Role not found")
    return cand


def _cand_out(c: JobCandidate, cls=CandidateOut):
    data = {k: getattr(c, k) for k in cls.model_fields if hasattr(c, k)}
    data["company_name"] = c.source.company_name
    return cls(**data)


# --- Settings + overview ---


@router.get("/settings", response_model=SettingsOut)
async def get_settings_(_: User = Admin, db: AsyncSession = Depends(get_db)) -> SettingsOut:
    s = await job_feed.get_feed_settings(db)
    if not await db.scalar(select(func.count()).select_from(JobSource)):
        await job_feed.seed_starter_sources(db)
    rows = await db.execute(select(JobCandidate.status, func.count()).group_by(JobCandidate.status))
    counts = {st: 0 for st in CANDIDATE_STATUSES}
    counts.update({st: n for st, n in rows.all()})
    return SettingsOut(
        enabled=s.enabled,
        title_keywords=s.title_keywords,
        locations=s.locations,
        include_remote=s.include_remote,
        ai_daily_cap=s.ai_daily_cap,
        last_run_at=s.last_run_at,
        last_run_summary=s.last_run_summary,
        counts=counts,
        reviewed_today=await job_feed.reviews_today(db),
        running=job_feed._run_lock.locked(),
    )


@router.put("/settings", response_model=SettingsOut)
async def save_settings(payload: SettingsIO, admin: User = Admin, db: AsyncSession = Depends(get_db)) -> SettingsOut:
    s = await job_feed.get_feed_settings(db)
    for k, v in payload.model_dump().items():
        setattr(s, k, v)
    await db.commit()
    return await get_settings_(admin, db)


@router.post("/run", status_code=202)
async def run_now(
    background_tasks: BackgroundTasks, source_id: UUID | None = None, _: User = Admin
) -> dict:
    if job_feed._run_lock.locked():
        raise HTTPException(409, "A fetch is already running. Refresh in a minute.")
    background_tasks.add_task(job_feed.run_feed, source_id)
    return {"started": True}


# --- Sources ---


@router.get("/sources", response_model=list[SourceOut])
async def list_sources(_: User = Admin, db: AsyncSession = Depends(get_db)) -> list[SourceOut]:
    sources = list(await db.scalars(select(JobSource).order_by(JobSource.company_name)))
    pend = dict(
        (await db.execute(
            select(JobCandidate.source_id, func.count()).where(JobCandidate.status == "pending").group_by(JobCandidate.source_id)
        )).all()
    )
    pub = dict(
        (await db.execute(
            select(JobCandidate.source_id, func.count()).where(JobCandidate.status == "approved").group_by(JobCandidate.source_id)
        )).all()
    )
    out = []
    for s in sources:
        o = SourceOut.model_validate(s)
        o.board_url = job_feed.BOARD_URLS.get(s.ats, "").format(t=s.board_token)
        o.pending = pend.get(s.id, 0)
        o.published = pub.get(s.id, 0)
        out.append(o)
    return out


@router.post("/sources", response_model=SourceOut, status_code=201)
async def add_source(payload: SourceIn, _: User = Admin, db: AsyncSession = Depends(get_db)) -> SourceOut:
    _validate_ats(payload.ats)
    try:
        posts = await job_feed.read_board(payload.ats, payload.board_token)
    except job_feed.BoardError as exc:
        raise HTTPException(400, f"Couldn't read that board: {exc}") from exc
    source = JobSource(
        company_name=payload.company_name.strip(),
        ats=payload.ats,
        board_token=payload.board_token.strip().strip("/"),
        logo_url=payload.logo_url or None,
        is_active=payload.is_active,
        last_total=len(posts),
    )
    db.add(source)
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(409, "That board is already in the list.") from exc
    await db.refresh(source)
    o = SourceOut.model_validate(source)
    o.board_url = job_feed.BOARD_URLS[source.ats].format(t=source.board_token)
    return o


@router.patch("/sources/{source_id}", response_model=SourceOut)
async def edit_source(source_id: UUID, payload: SourcePatch, _: User = Admin, db: AsyncSession = Depends(get_db)) -> SourceOut:
    source = await db.get(JobSource, source_id)
    if source is None:
        raise HTTPException(404, "Company not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(source, k, v.strip() if isinstance(v, str) else v)
    await db.commit()
    await db.refresh(source)
    return SourceOut.model_validate(source)


@router.delete("/sources/{source_id}", status_code=204)
async def delete_source(source_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> None:
    """Removes the company and its unpublished roles. Jobs already published
    from it stay (unlinked); unpublish them from Jobs if needed."""
    source = await db.get(JobSource, source_id)
    if source is None:
        raise HTTPException(404, "Company not found")
    await db.delete(source)
    await db.commit()


@router.get("/detect")
async def detect(company: str = Query(min_length=2, max_length=120), _: User = Admin) -> list[dict]:
    return await job_feed.detect_board(company)


# --- Queue ---


@router.get("/candidates")
async def list_candidates(
    status: str = Query("pending"),
    q: str | None = Query(None, max_length=200),
    source_id: UUID | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    _: User = Admin,
    db: AsyncSession = Depends(get_db),
) -> dict:
    if status not in CANDIDATE_STATUSES:
        raise HTTPException(400, "Unknown status")
    filters = [JobCandidate.status == status]
    if source_id:
        filters.append(JobCandidate.source_id == source_id)
    if q:
        filters.append(JobCandidate.title.ilike(f"%{q.replace('%', '').replace('_', '')}%"))
    total = await db.scalar(select(func.count()).select_from(JobCandidate).where(*filters)) or 0
    order = (
        (JobCandidate.ai_score.desc().nulls_last(), JobCandidate.first_seen_at.desc())
        if status in ("pending", "filtered")
        else (JobCandidate.first_seen_at.desc(),)
    )
    rows = list(
        await db.scalars(
            select(JobCandidate)
            .where(*filters)
            .order_by(*order)
            .offset((page - 1) * page_size)
            .limit(page_size)
            .options(selectinload(JobCandidate.source))
        )
    )
    slugs = {}
    job_ids = [c.job_id for c in rows if c.job_id]
    if job_ids:
        slugs = dict((await db.execute(select(JobOpportunity.id, JobOpportunity.slug).where(JobOpportunity.id.in_(job_ids)))).all())
    items = []
    for c in rows:
        o = _cand_out(c)
        o.job_slug = slugs.get(c.job_id) if c.job_id else None
        items.append(o)
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/candidates/{cid}", response_model=CandidateDetail)
async def get_candidate(cid: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> CandidateDetail:
    return _cand_out(await _candidate(db, cid), CandidateDetail)


class Decision(BaseModel):
    ids: list[UUID] = Field(min_length=1, max_length=100)
    action: str  # approve | reject | requeue


@router.post("/candidates/decide")
async def decide(
    payload: Decision,
    background_tasks: BackgroundTasks,
    admin: User = Admin,
    db: AsyncSession = Depends(get_db),
) -> dict:
    if payload.action not in ("approve", "reject", "requeue"):
        raise HTTPException(400, "Unknown action")
    done = 0
    approved: list[UUID] = []
    for cid in payload.ids:
        cand = await db.get(JobCandidate, cid, options=(selectinload(JobCandidate.source),))
        if cand is None:
            continue
        if payload.action == "approve":
            if cand.closed_at is not None:
                continue
            job = await job_feed.approve(db, cand, admin)
            background_tasks.add_task(generate_for_job, job.id)
            approved.append(job.id)
        elif payload.action == "reject":
            if cand.status == "approved" and cand.job_id:
                job = await db.get(JobOpportunity, cand.job_id)
                if job is not None:
                    job.status = JobStatus.DRAFT
            cand.status = "rejected"
            cand.decided_at = datetime.now(timezone.utc)
            await db.commit()
        else:  # back to the AI / the queue
            cand.status = "review" if cand.ai_score is None else "pending"
            cand.decided_at = None
            await db.commit()
        done += 1
    if approved:
        # One pass for the whole batch: member skills are worked out once, and
        # a member matching several of these jobs gets one push, not several.
        background_tasks.add_task(notify_jobs_published, approved)
    return {"done": done}
