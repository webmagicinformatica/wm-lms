"""Premium onboarding: the details the AI career features need.

GET  /api/premium/onboarding           answers so far, choices, what we already know (profile, CV, verified skills)
PUT  /api/premium/onboarding           save answers (any subset; each wizard step saves)
POST /api/premium/onboarding/complete  mark done
POST /api/premium/onboarding/skip      not now (asked again from the dashboard banner)
GET  /api/admin/premium/members        admin: Premium members with their onboarding answers
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import not_expired_clause
from app.core.deps import require_role
from app.database import get_db
from app.models.career_profile import CareerProfile
from app.models.cv_profile import CvProfile
from app.models.student_profile import StudentProfile
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionStatus
from app.models.user import Role, User
from app.services.career_profile import STATUSES, TIMELINES, WORK_MODES, EXPERIENCE, clean_answers, describe, get_career_profile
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


# ---------- admin ----------


class MemberRead(BaseModel):
    user_id: str
    name: str
    email: str
    phone: str | None
    since: datetime
    until: datetime | None
    source: str
    onboarding: str  # done | skipped | started | not_started
    summary: str
    target_roles: list[str]
    has_cv: bool


@router.get("/admin/premium/members", response_model=list[MemberRead])
async def premium_members(_: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)) -> list[MemberRead]:
    subs = list(
        await db.scalars(
            select(Subscription)
            .where(
                Subscription.plan == SubscriptionPlan.PREMIUM,
                Subscription.status == SubscriptionStatus.ACTIVE,
                not_expired_clause(),
            )
            .options(selectinload(Subscription.user))
            .order_by(Subscription.created_at.desc())
        )
    )
    ids = [s.user_id for s in subs]
    careers = {c.user_id: c for c in await db.scalars(select(CareerProfile).where(CareerProfile.user_id.in_(ids)))} if ids else {}
    cvs = set(await db.scalars(select(CvProfile.user_id).where(CvProfile.user_id.in_(ids)))) if ids else set()
    out, seen = [], set()
    for s in subs:
        if s.user_id in seen:
            continue
        seen.add(s.user_id)
        c = careers.get(s.user_id)
        state = (
            "done" if c and c.completed_at else "skipped" if c and c.skipped_at else "started" if c and c.answers else "not_started"
        )
        out.append(
            MemberRead(
                user_id=str(s.user_id),
                name=s.user.name,
                email=s.user.email,
                phone=s.user.phone_number,
                since=s.created_at,
                until=s.current_period_end,
                source=s.source.value,
                onboarding=state,
                summary=describe(c.answers) if c else "",
                target_roles=(c.answers or {}).get("target_roles", []) if c else [],
                has_cv=s.user_id in cvs,
            )
        )
    return out
