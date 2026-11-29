import uuid
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import require_plan_feature
from app.services.job_assessments import generate_for_job
from app.core.deps import get_current_user, require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.slugify import slugify
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.job import ApplyMethod, EmploymentType, JobOpportunity, JobStatus, WorkMode
from app.models.saved_job import SavedJob
from app.models.career_tools import JobApplication
from app.models.user import Role, User
from app.schemas.job import JobCreate, JobListResponse, JobRead, JobUpdate
from app.schemas.saved_job import SavedJobRead, SavedJobUpdate
from app.services.premium_notifications import notify_job_published
from app.services.taxonomy import get_or_create_tags

router = APIRouter(prefix="/api", tags=["jobs"])

DETAIL_OPTIONS = (
    selectinload(JobOpportunity.category),
    selectinload(JobOpportunity.tags),
)

DEFAULT_PAGE_SIZE = 8


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "job"
    slug = base
    while await db.scalar(select(JobOpportunity).where(JobOpportunity.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_or_404(db: AsyncSession, job_id: UUID) -> JobOpportunity:
    job = await db.get(JobOpportunity, job_id, options=DETAIL_OPTIONS)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return job


def _validate_apply_target(job: JobOpportunity) -> None:
    if job.apply_method == ApplyMethod.EXTERNAL_LINK and not job.apply_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="apply_url is required when apply_method is EXTERNAL_LINK",
        )
    if job.apply_method == ApplyMethod.EMAIL and not job.apply_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="apply_email is required when apply_method is EMAIL",
        )


async def _saved_job_ids(db: AsyncSession, user: User | None, job_ids: list[UUID]) -> set[UUID]:
    """Batch "is this job saved by the current user" lookup -- one query for
    the whole page instead of one per row. Staff have no saved jobs."""
    if user is None or user.role != Role.STUDENT or not job_ids:
        return set()
    rows = await db.scalars(
        select(SavedJob.job_id).where(SavedJob.user_id == user.id, SavedJob.job_id.in_(job_ids))
    )
    return set(rows)


def _stamp_saved(jobs: list[JobOpportunity], saved_ids: set[UUID]) -> list[JobOpportunity]:
    """Sets a transient (non-mapped) is_saved attribute JobRead.from_attributes
    picks up -- simplest way to thread a per-user computed flag through
    FastAPI's response_model=JobRead auto-serialization without hand-building
    every response object."""
    for job in jobs:
        job.is_saved = job.id in saved_ids  # type: ignore[attr-defined]
    return jobs


# --- Admin curation ---


@router.post("/admin/jobs", response_model=JobRead, status_code=status.HTTP_201_CREATED)
async def create_job(
    payload: JobCreate,
    background_tasks: BackgroundTasks,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> JobOpportunity:
    slug = payload.slug or await _unique_slug(db, payload.title)
    tags = await get_or_create_tags(db, payload.tag_names)
    job = JobOpportunity(
        title=payload.title,
        slug=slug,
        company_name=payload.company_name,
        logo_url=payload.logo_url,
        description=payload.description,
        location=payload.location,
        employment_type=payload.employment_type,
        work_mode=payload.work_mode,
        salary_min=payload.salary_min,
        salary_max=payload.salary_max,
        salary_currency=payload.salary_currency,
        experience_min_years=payload.experience_min_years,
        experience_max_years=payload.experience_max_years,
        apply_method=payload.apply_method,
        apply_url=payload.apply_url,
        apply_email=payload.apply_email,
        category_id=payload.category_id,
        posted_by_id=admin.id,
        tags=tags,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job, attribute_names=["category", "tags"])
    if job.status == JobStatus.PUBLISHED:
        background_tasks.add_task(generate_for_job, job.id)
        background_tasks.add_task(notify_job_published, job.id)
    return job


@router.get("/admin/jobs", response_model=list[JobRead])
async def list_jobs_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[JobOpportunity]:
    query = (
        select(JobOpportunity).order_by(JobOpportunity.created_at.desc()).options(*DETAIL_OPTIONS)
    )
    return list(await db.scalars(query))


@router.get("/admin/jobs/paged", response_model=Page[JobRead])
async def list_jobs_admin_paged(
    page_params: PageParams = Depends(),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[JobRead]:
    """Paginated admin jobs table (the unpaginated /admin/jobs stays for the
    dashboard)."""
    query = (
        select(JobOpportunity)
        .order_by(JobOpportunity.created_at.desc(), JobOpportunity.id)
        .options(*DETAIL_OPTIONS)
    )
    jobs, total = await paginate_scalars(db, query, page_params)
    return Page[JobRead](
        items=[JobRead.model_validate(j) for j in jobs],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.get("/admin/jobs/{job_id}", response_model=JobRead)
async def get_job_admin(
    job_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> JobOpportunity:
    return await _get_or_404(db, job_id)


@router.patch("/admin/jobs/{job_id}", response_model=JobRead)
async def update_job(
    job_id: UUID,
    payload: JobUpdate,
    background_tasks: BackgroundTasks,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> JobOpportunity:
    job = await _get_or_404(db, job_id)
    was_published = job.status == JobStatus.PUBLISHED
    updates = payload.model_dump(exclude_unset=True)
    # Regenerate the AI assessment when the job goes live or its content changes.
    content_changed = bool({"title", "description", "tag_names"} & updates.keys())
    tag_names = updates.pop("tag_names", None)
    for field, value in updates.items():
        setattr(job, field, value)
    if tag_names is not None:
        job.tags = await get_or_create_tags(db, tag_names)
    _validate_apply_target(job)
    await db.commit()
    await db.refresh(job, attribute_names=["category", "tags"])
    if job.status == JobStatus.PUBLISHED and (not was_published or content_changed):
        background_tasks.add_task(generate_for_job, job.id)
    if job.status == JobStatus.PUBLISHED and not was_published:
        # Premium members it matches hear about it (once per job, see the ledger).
        background_tasks.add_task(notify_job_published, job.id)
    return job


@router.delete("/admin/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_job(
    job_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    job = await _get_or_404(db, job_id)
    await db.delete(job)
    await db.commit()


# --- Student-facing (plan-gated: job_board feature) ---


@router.get("/jobs", response_model=JobListResponse)
async def list_jobs(
    q: str | None = Query(default=None, description="Search by title or company"),
    location: str | None = Query(default=None),
    employment_type: EmploymentType | None = Query(default=None),
    work_mode: WorkMode | None = Query(default=None),
    category_id: UUID | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=DEFAULT_PAGE_SIZE, ge=1, le=50),
    user: User = Depends(require_plan_feature("job_board")),
    db: AsyncSession = Depends(get_db),
) -> JobListResponse:
    filters = [JobOpportunity.status == JobStatus.PUBLISHED]
    if q:
        filters.append(
            JobOpportunity.title.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | JobOpportunity.company_name.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
        )
    if location:
        filters.append(JobOpportunity.location.ilike(contains_pattern(location), escape=LIKE_ESCAPE))
    if employment_type:
        filters.append(JobOpportunity.employment_type == employment_type)
    if work_mode:
        filters.append(JobOpportunity.work_mode == work_mode)
    if category_id:
        filters.append(JobOpportunity.category_id == category_id)

    total = await db.scalar(select(func.count()).select_from(JobOpportunity).where(*filters))

    query = (
        select(JobOpportunity)
        .where(*filters)
        .order_by(JobOpportunity.created_at.desc())
        .options(*DETAIL_OPTIONS)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    jobs = list(await db.scalars(query))
    saved_ids = await _saved_job_ids(db, user, [j.id for j in jobs])
    return JobListResponse(
        items=[JobRead.model_validate(j) for j in _stamp_saved(jobs, saved_ids)],
        total=total or 0,
        page=page,
        page_size=page_size,
    )


@router.get("/jobs/{slug}", response_model=JobRead)
async def get_job(
    slug: str,
    user: User = Depends(require_plan_feature("job_board")),
    db: AsyncSession = Depends(get_db),
) -> JobOpportunity:
    job = await db.scalar(
        select(JobOpportunity)
        .where(JobOpportunity.slug == slug, JobOpportunity.status == JobStatus.PUBLISHED)
        .options(*DETAIL_OPTIONS)
    )
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    saved_ids = await _saved_job_ids(db, user, [job.id])
    _stamp_saved([job], saved_ids)
    return job


@router.put("/jobs/{job_id}/save", response_model=SavedJobRead)
async def set_job_saved(
    job_id: UUID,
    payload: SavedJobUpdate,
    user: User = Depends(require_role(Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> SavedJobRead:
    job = await db.get(JobOpportunity, job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    existing = await db.scalar(
        select(SavedJob).where(SavedJob.job_id == job_id, SavedJob.user_id == user.id)
    )
    # The application tracker (app/api/routes/career_tools.py) lists saved
    # jobs as "Saved"; un-saving removes the job only while it is still Saved.
    tracked = await db.scalar(
        select(JobApplication).where(JobApplication.job_id == job_id, JobApplication.user_id == user.id)
    )
    if payload.saved:
        if existing is None:
            db.add(SavedJob(user_id=user.id, job_id=job_id))
        if tracked is None:
            db.add(JobApplication(user_id=user.id, job_id=job_id, status="SAVED"))
    else:
        if existing is not None:
            await db.delete(existing)
        if tracked is not None and tracked.status == "SAVED":
            await db.delete(tracked)
    await db.commit()
    return SavedJobRead(saved=payload.saved)


@router.get("/student/saved-jobs", response_model=list[JobRead])
async def list_saved_jobs(
    user: User = Depends(require_role(Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[JobOpportunity]:
    query = (
        select(JobOpportunity)
        .join(SavedJob, SavedJob.job_id == JobOpportunity.id)
        .where(SavedJob.user_id == user.id)
        .order_by(SavedJob.created_at.desc())
        .options(*DETAIL_OPTIONS)
    )
    jobs = list(await db.scalars(query))
    return _stamp_saved(jobs, {j.id for j in jobs})
