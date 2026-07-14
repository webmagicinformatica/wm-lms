from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import premium_user_ids_subquery
from app.core.deps import require_role
from app.database import get_db
from app.models.student_profile import StudentProfile
from app.models.taxonomy import Tag
from app.models.user import Role, User
from app.schemas.student_profile import StudentProfileAdminRead
from app.schemas.taxonomy import TagRead

router = APIRouter(prefix="/api/admin", tags=["admin-candidates"])


@router.get("/candidates", response_model=list[StudentProfileAdminRead])
async def list_candidates(
    skill: str | None = Query(default=None, description="Filter by skill tag slug or name"),
    q: str | None = Query(default=None, description="Search by student name, email, or headline"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[StudentProfileAdminRead]:
    query = (
        select(StudentProfile)
        .join(User, User.id == StudentProfile.user_id)
        .options(selectinload(StudentProfile.skills), selectinload(StudentProfile.user))
        .order_by(StudentProfile.updated_at.desc())
    )
    if skill:
        query = query.join(StudentProfile.skills).where(
            (Tag.slug == skill) | (Tag.name.ilike(skill))
        )
    if q:
        query = query.where(
            User.name.ilike(f"%{q}%")
            | User.email.ilike(f"%{q}%")
            | StudentProfile.headline.ilike(f"%{q}%")
        )

    profiles = list(await db.scalars(query))

    premium_user_ids = set(await db.scalars(premium_user_ids_subquery()))

    return [
        StudentProfileAdminRead(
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
        for profile in profiles
    ]
