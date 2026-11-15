import csv
import io
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import premium_user_ids_subquery
from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern, escape_like
from app.core.pagination import PageParams, count_rows
from app.database import get_db
from app.models.student_profile import StudentProfile
from app.models.subscription import Subscription
from app.models.taxonomy import Tag
from app.models.user import Role, User
from app.schemas.student_profile import StudentProfileAdminRead
from app.schemas.taxonomy import TagRead

router = APIRouter(prefix="/api/admin", tags=["admin-candidates"])

EXPORT_ROW_LIMIT = 50_000

CANDIDATE_SORT_COLUMNS = {
    "updated": StudentProfile.updated_at,
    "name": User.name,
}


class CandidateSummary(BaseModel):
    """Totals over the whole filtered set (not just the current page)."""

    total_profiles: int
    with_cv: int
    premium: int


class CandidateListResponse(BaseModel):
    items: list[StudentProfileAdminRead]
    total: int
    page: int
    page_size: int
    summary: CandidateSummary


def _candidates_query(skill: str | None, q: str | None, ids: list[UUID] | None = None):
    query = select(StudentProfile).join(User, User.id == StudentProfile.user_id)
    if skill:
        query = query.join(StudentProfile.skills).where(
            (Tag.slug == skill) | (Tag.name.ilike(escape_like(skill), escape=LIKE_ESCAPE))
        )
    if q:
        query = query.where(
            User.name.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | User.email.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | StudentProfile.headline.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
        )
    if ids:
        query = query.where(StudentProfile.id.in_(ids))
    return query


PROFILE_OPTIONS = (selectinload(StudentProfile.skills), selectinload(StudentProfile.user))


def _to_admin_read(profile: StudentProfile, premium_user_ids: set[UUID]) -> StudentProfileAdminRead:
    return StudentProfileAdminRead(
        id=profile.id,
        avatar_url=profile.avatar_url,
        headline=profile.headline,
        resume_url=profile.resume_url,
        resume_file_name=profile.resume_file_name,
        linkedin_url=profile.linkedin_url,
        portfolio_url=profile.portfolio_url,
        skills=[TagRead.model_validate(tag) for tag in profile.skills],
        updated_at=profile.updated_at,
        user_id=profile.user_id,
        student_name=profile.user.name,
        student_email=profile.user.email,
        has_premium_access=profile.user_id in premium_user_ids,
    )


@router.get("/candidates", response_model=list[StudentProfileAdminRead])
async def list_candidates(
    skill: str | None = Query(default=None, description="Filter by skill tag slug or name"),
    q: str | None = Query(default=None, description="Search by student name, email, or headline"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[StudentProfileAdminRead]:
    """Unpaginated list (kept for the admin dashboard's counts); the
    Candidates table uses /candidates/paged."""
    query = _candidates_query(skill, q).options(*PROFILE_OPTIONS).order_by(StudentProfile.updated_at.desc())
    profiles = list(await db.scalars(query))
    premium_user_ids = set(await db.scalars(premium_user_ids_subquery()))
    return [_to_admin_read(profile, premium_user_ids) for profile in profiles]


@router.get("/candidates/paged", response_model=CandidateListResponse)
async def list_candidates_paged(
    skill: str | None = Query(default=None, description="Filter by skill tag slug or name"),
    q: str | None = Query(default=None, description="Search by student name, email, or headline"),
    sort: Literal["updated", "name"] = Query(default="updated"),
    direction: Literal["asc", "desc"] = Query(default="desc", alias="dir"),
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> CandidateListResponse:
    base = _candidates_query(skill, q)
    total = await count_rows(db, base)

    column = CANDIDATE_SORT_COLUMNS[sort]
    ordering = column.asc() if direction == "asc" else column.desc()
    profiles = list(
        await db.scalars(
            base.options(*PROFILE_OPTIONS)
            .order_by(ordering, StudentProfile.id).offset(page_params.offset).limit(page_params.page_size)
        )
    )

    # Both summary counts in one conditional-aggregate query over the
    # filtered profiles (premium membership as an IN subquery, not a loaded
    # id set).
    premium_subquery = premium_user_ids_subquery()
    filtered_ids = base.with_only_columns(StudentProfile.id).subquery()
    with_cv, premium = (
        await db.execute(
            select(
                func.count().filter(StudentProfile.resume_url.is_not(None)),
                func.count().filter(StudentProfile.user_id.in_(premium_subquery)),
            ).where(StudentProfile.id.in_(select(filtered_ids.c.id)))
        )
    ).one()

    # Premium flags for this page's rows only.
    page_user_ids = [profile.user_id for profile in profiles]
    premium_user_ids = (
        set(await db.scalars(premium_subquery.where(Subscription.user_id.in_(page_user_ids))))
        if profiles
        else set()
    )

    return CandidateListResponse(
        items=[_to_admin_read(profile, premium_user_ids) for profile in profiles],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
        summary=CandidateSummary(total_profiles=total, with_cv=with_cv or 0, premium=premium or 0),
    )


@router.get("/candidates/export.csv")
async def export_candidates_csv(
    skill: str | None = Query(default=None),
    q: str | None = Query(default=None),
    ids: list[UUID] | None = Query(default=None, description='Only these profiles ("Export selected")'),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    query = _candidates_query(skill, q, ids).options(*PROFILE_OPTIONS).order_by(StudentProfile.updated_at.desc()).limit(EXPORT_ROW_LIMIT)
    profiles = list(await db.scalars(query))
    premium_user_ids = set(await db.scalars(premium_user_ids_subquery()))

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Name", "Email", "Headline", "Skills", "CV", "LinkedIn", "Portfolio", "Premium", "Updated (UTC)"])
    for profile in profiles:
        writer.writerow(
            [
                csv_cell(profile.user.name),
                csv_cell(profile.user.email),
                csv_cell(profile.headline),
                csv_cell(", ".join(tag.name for tag in profile.skills)),
                csv_cell(profile.resume_url),
                csv_cell(profile.linkedin_url),
                csv_cell(profile.portfolio_url),
                "Yes" if profile.user_id in premium_user_ids else "No",
                profile.updated_at.strftime("%Y-%m-%d %H:%M"),
            ]
        )
    return Response(
        content="﻿" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="candidates.csv"'},
    )
