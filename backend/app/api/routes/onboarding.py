"""Premium onboarding: the details the AI career features need.

GET  /api/premium/onboarding           answers so far, choices, what we already know (profile, CV, verified skills)
PUT  /api/premium/onboarding           save answers (any subset; each wizard step saves)
POST /api/premium/onboarding/complete  mark done
POST /api/premium/onboarding/skip      not now (asked again from the dashboard banner)

The admin list of Premium members (with onboarding status) is
GET /api/admin/premium/members in admin_premium.py.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.models.career_profile import CareerProfile
from app.models.cv_profile import CvProfile
from app.models.student_profile import StudentProfile
from app.models.user import Role, User
from app.services.career_profile import STATUSES, TIMELINES, WORK_MODES, EXPERIENCE, clean_answers, get_career_profile
from app.services.premium import has_premium
from app.services.site_features import get_site_features
from app.services.skills import user_skills

router = APIRouter(prefix="/api", tags=["premium-onboarding"])


class OnboardingRead(BaseModel):
    answers: dict
    completed: bool
    skipped: bool
    has_cv: bool
    cv_file_name: str | None
    headline: str
    linkedin_url: str
    portfolio_url: str
    profile_skills: list[str]
    verified_skills: list[str]
    choices: dict


class OnboardingSave(BaseModel):
    answers: dict


async def _gate(db: AsyncSession, user: User) -> None:
    if not (await get_site_features(db)).premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available")
    if not await has_premium(db, user):
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="Onboarding is part of Premium.")


async def _read(db: AsyncSession, user: User) -> OnboardingRead:
    career = await get_career_profile(db, user.id)
    cv = await db.scalar(select(CvProfile).where(CvProfile.user_id == user.id))
    profile = await db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == user.id).options(selectinload(StudentProfile.skills))
    )
    skills = await user_skills(db, user.id)
    return OnboardingRead(
        answers=career.answers if career else {},
        completed=bool(career and career.completed_at),
        skipped=bool(career and career.skipped_at),
        has_cv=cv is not None,
        cv_file_name=cv.source_file_name if cv else None,
        headline=(profile.headline if profile else "") or "",
        linkedin_url=(profile.linkedin_url if profile else "") or "",
        portfolio_url=(profile.portfolio_url if profile else "") or "",
        profile_skills=[t.name for t in profile.skills] if profile else [],
        verified_skills=sorted(s.name for s in skills.values() if s.verified),
        choices={
            "status": STATUSES,
            "experience_years": EXPERIENCE,
            "timeline": TIMELINES,
            "work_modes": WORK_MODES,
        },
    )


async def _career(db: AsyncSession, user: User) -> CareerProfile:
    career = await get_career_profile(db, user.id)
    if career is None:
        career = CareerProfile(user_id=user.id, answers={})
        db.add(career)
    return career


@router.get("/premium/onboarding", response_model=OnboardingRead)
async def get_onboarding(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> OnboardingRead:
    await _gate(db, user)
    return await _read(db, user)


@router.put("/premium/onboarding", response_model=OnboardingRead)
async def save_onboarding(
    payload: OnboardingSave,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> OnboardingRead:
    await _gate(db, user)
    career = await _career(db, user)
    career.answers = {**(career.answers or {}), **clean_answers(payload.answers)}
    await db.commit()
    return await _read(db, user)


@router.post("/premium/onboarding/complete", response_model=OnboardingRead)
async def complete_onboarding(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> OnboardingRead:
    await _gate(db, user)
    career = await _career(db, user)
    career.completed_at = datetime.now(timezone.utc)
    await db.commit()
    return await _read(db, user)


@router.post("/premium/onboarding/skip", status_code=204)
async def skip_onboarding(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> None:
    await _gate(db, user)
    career = await _career(db, user)
    career.skipped_at = datetime.now(timezone.utc)
    await db.commit()
