from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import has_old_plan_premium_perks
from app.core.deps import require_role
from app.database import get_db
from app.models.student_profile import StudentProfile
from app.models.user import Role, User
from app.schemas.student_profile import StudentProfileRead, StudentProfileUpdate
from app.services.taxonomy import get_or_create_tags

router = APIRouter(prefix="/api/student", tags=["student-profile"])


async def _get_profile(db: AsyncSession, user_id) -> StudentProfile | None:
    return await db.scalar(
        select(StudentProfile)
        .where(StudentProfile.user_id == user_id)
        .options(selectinload(StudentProfile.skills))
    )


@router.get("/profile", response_model=StudentProfileRead)
async def get_my_profile(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudentProfile:
    profile = await _get_profile(db, user.id)
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return profile


@router.patch("/profile", response_model=StudentProfileRead)
async def update_my_profile(
    payload: StudentProfileUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudentProfile:
    profile = await _get_profile(db, user.id)

    updates = payload.model_dump(exclude_unset=True)
    skill_names = updates.pop("skill_names", None)

    # Resume upload is an old-plan perk (has_old_plan_premium_perks; see the
    # kind="CV" gate in uploads.py; a live Premium Career pass also counts),
    # not the Premium Career rule. The frontend disables the field for non-Premium students,
    # but this is the authoritative check -- without it, a non-Premium user
    # could PATCH resume_url directly, and since the frontend always submits
    # every field, a disabled input would serialize as null and silently wipe
    # out a resume saved during a since-lapsed Premium period.
    if not await has_old_plan_premium_perks(db, user):
        updates.pop("resume_url", None)
        updates.pop("resume_file_name", None)
    # Resolve tags before touching profile.skills: get_or_create_tags flushes
    # internally, and reassigning a relationship collection on an
    # already-flushed object triggers an implicit lazy load of its prior
    # value to diff against -- which raises MissingGreenlet under
    # AsyncSession. Passing skills into the constructor (create path) or
    # reassigning on an object whose collection was already eager-loaded via
    # selectinload (update path, see _get_profile) both avoid that lazy load.
    skills = await get_or_create_tags(db, skill_names) if skill_names is not None else None

    if profile is None:
        profile = StudentProfile(user_id=user.id, skills=skills or [], **updates)
        db.add(profile)
    else:
        for field, value in updates.items():
            setattr(profile, field, value)
        if skills is not None:
            profile.skills = skills

    await db.commit()
    await db.refresh(profile, attribute_names=["skills"])
    return profile
