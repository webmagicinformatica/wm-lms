import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import require_plan_feature
from app.core.deps import require_role
from app.core.slugify import slugify
from app.database import get_db
from app.models.job import ApplyMethod, JobOpportunity, JobStatus
from app.models.user import Role, User
from app.schemas.job import JobCreate, JobRead, JobUpdate
from app.services.taxonomy import get_or_create_tags

router = APIRouter(prefix="/api", tags=["jobs"])

DETAIL_OPTIONS = (
    selectinload(JobOpportunity.category),
    selectinload(JobOpportunity.tags),
)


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


# --- Admin curation ---


@router.post("/admin/jobs", response_model=JobRead, status_code=status.HTTP_201_CREATED)
async def create_job(
    payload: JobCreate,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> JobOpportunity:
    slug = payload.slug or await _unique_slug(db, payload.title)
    tags = await get_or_create_tags(db, payload.tag_names)
    job = JobOpportunity(
        title=payload.title,
        slug=slug,
        company_name=payload.company_name,
        description=payload.description,
        location=payload.location,
        employment_type=payload.employment_type,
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
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> JobOpportunity:
    job = await _get_or_404(db, job_id)
    updates = payload.model_dump(exclude_unset=True)
    tag_names = updates.pop("tag_names", None)
    for field, value in updates.items():
        setattr(job, field, value)
    if tag_names is not None:
        job.tags = await get_or_create_tags(db, tag_names)
    _validate_apply_target(job)
    await db.commit()
    await db.refresh(job, attribute_names=["category", "tags"])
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


# --- Student-facing (Premium-gated) ---


@router.get("/jobs", response_model=list[JobRead])
async def list_jobs(
    _: User = Depends(require_plan_feature("job_board")),
    db: AsyncSession = Depends(get_db),
) -> list[JobOpportunity]:
    query = (
        select(JobOpportunity)
        .where(JobOpportunity.status == JobStatus.PUBLISHED)
        .order_by(JobOpportunity.created_at.desc())
        .options(*DETAIL_OPTIONS)
    )
    return list(await db.scalars(query))


@router.get("/jobs/{slug}", response_model=JobRead)
async def get_job(
    slug: str,
    _: User = Depends(require_plan_feature("job_board")),
    db: AsyncSession = Depends(get_db),
) -> JobOpportunity:
    job = await db.scalar(
        select(JobOpportunity)
        .where(JobOpportunity.slug == slug, JobOpportunity.status == JobStatus.PUBLISHED)
        .options(*DETAIL_OPTIONS)
    )
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return job
