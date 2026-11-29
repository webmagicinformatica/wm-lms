"""Premium onboarding: the details the AI career features need.

GET  /api/premium/onboarding           answers so far, choices, what we already know (profile, CV, verified skills)
PUT  /api/premium/onboarding           save answers (any subset; each wizard step saves)
POST /api/premium/onboarding/complete  mark done
POST /api/premium/onboarding/skip      not now (asked again from the dashboard banner)
POST /api/premium/onboarding/extras/dismiss  hide the one-time "Complete your profile" card (P4-01)

P4-01 fields (pay, skill ratings, weak areas, education, WhatsApp) are answers
like the rest (app/services/career_profile.py FIELDS). `job_alerts` is not an
answer: it reads and writes the same settings as P2-23 (User.premium_value_alerts,
shown as "Job matches and follow-ups" under Profile -> Notifications) and the
weekly email switch (JobAlertPref, on the Applications page):
  instant = both on, weekly = weekly email only, off = job alerts off.

The admin list of Premium members (with onboarding status) is
GET /api/admin/premium/members in admin_premium.py.
"""

from collections import Counter
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.models.career_profile import CareerProfile
from app.models.career_tools import JobAlertPref
from app.models.cv_profile import CvProfile
from app.models.student_profile import StudentProfile
from app.models.user import Role, User
from app.services.career_profile import (
    EXPERIENCE,
    EXTRAS_DISMISSED,
    JOB_ALERT_CHOICES,
    STATUSES,
    TIMELINES,
    WORK_MODES,
    AnswerError,
    clean_answers,
    extras_needed,
    get_career_profile,
    preference_fit,
)
from app.services.premium import has_premium
from app.services.site_features import get_site_features
from app.services.skills import norm, published_jobs, user_skills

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
    # Skills to self-rate: verified ones first, then what jobs for their target roles ask for.
    skill_options: list[str] = []
    job_alerts: str = "instant"
    # Finished onboarding before the P4-01 fields: show the one-time card.
    extras_needed: bool = False
    choices: dict


class OnboardingSave(BaseModel):
    answers: dict = {}
    job_alerts: str | None = None


async def _gate(db: AsyncSession, user: User) -> None:
    if not (await get_site_features(db)).premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available")
    if not await has_premium(db, user):
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="Onboarding is part of Premium.")


async def job_alert_choice(db: AsyncSession, user: User) -> str:
    pref = await db.get(JobAlertPref, user.id)
    if pref is not None and not pref.enabled:
        return "off"
    return "instant" if user.premium_value_alerts else "weekly"


async def set_job_alert_choice(db: AsyncSession, user: User, choice: str) -> None:
    if choice not in JOB_ALERT_CHOICES:
        raise HTTPException(status_code=422, detail="Pick how you want job alerts.")
    pref = await db.get(JobAlertPref, user.id)
    if pref is None:
        pref = JobAlertPref(user_id=user.id, enabled=True)
        db.add(pref)
    pref.enabled = choice != "off"
    if choice != "off":
        # "off" leaves the P2-23 switch alone: it also covers follow-ups and
        # course-skill tips, and JobAlertPref off already stops job alerts.
        user.premium_value_alerts = choice == "instant"


async def _skill_options(db: AsyncSession, answers: dict, verified: list[str], profile_skills: list[str]) -> list[str]:
    """Up to 10 skills to rate: verified, then the most-asked skills in jobs for
    their target roles, then skills they listed themselves."""
    asked: Counter[str] = Counter()
    names: dict[str, str] = {}
    if answers.get("target_roles"):
        for job in await published_jobs(db):
            if preference_fit({"target_roles": answers["target_roles"]}, job.title, None, None):
                for tag in job.tags:
                    key = norm(tag.name)
                    if key:
                        asked[key] += 1
                        names.setdefault(key, tag.name)
    out: dict[str, str] = {}
    for name in [*verified, *(names[k] for k, _ in asked.most_common(12)), *profile_skills, *(answers.get("skill_ratings") or {})]:
        key = norm(name)
        if key and key not in out:
            out[key] = name
    return list(out.values())[:10]


async def _read(db: AsyncSession, user: User) -> OnboardingRead:
    career = await get_career_profile(db, user.id)
    cv = await db.scalar(select(CvProfile).where(CvProfile.user_id == user.id))
    profile = await db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == user.id).options(selectinload(StudentProfile.skills))
    )
    skills = await user_skills(db, user.id)
    answers = dict(career.answers or {}) if career else {}
    answers.pop(EXTRAS_DISMISSED, None)
    verified = sorted(s.name for s in skills.values() if s.verified)
    profile_skills = [t.name for t in profile.skills] if profile else []
    return OnboardingRead(
        answers=answers,
        completed=bool(career and career.completed_at),
        skipped=bool(career and career.skipped_at),
        has_cv=cv is not None,
        cv_file_name=cv.source_file_name if cv else None,
        headline=(profile.headline if profile else "") or "",
        linkedin_url=(profile.linkedin_url if profile else "") or "",
        portfolio_url=(profile.portfolio_url if profile else "") or "",
        profile_skills=profile_skills,
        verified_skills=verified,
        skill_options=await _skill_options(db, answers, verified, profile_skills),
        job_alerts=await job_alert_choice(db, user),
        extras_needed=extras_needed(career),
        choices={
            "status": STATUSES,
            "experience_years": EXPERIENCE,
            "timeline": TIMELINES,
            "work_modes": WORK_MODES,
            "job_alerts": JOB_ALERT_CHOICES,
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
    try:
        cleaned = clean_answers(payload.answers)
    except AnswerError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if payload.job_alerts is not None:
        await set_job_alert_choice(db, user, payload.job_alerts)
    career = await _career(db, user)
    career.answers = {**(career.answers or {}), **cleaned}
    await db.commit()
    return await _read(db, user)


@router.post("/premium/onboarding/complete", response_model=OnboardingRead)
async def complete_onboarding(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> OnboardingRead:
    await _gate(db, user)
    career = await _career(db, user)
    career.completed_at = datetime.now(timezone.utc)
    # Finishing this wizard means they've seen the P4-01 steps (even if they
    # skipped them), so the one-time "Complete your profile" card is not for them.
    career.answers = {**(career.answers or {}), EXTRAS_DISMISSED: True}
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


@router.post("/premium/onboarding/extras/dismiss", status_code=204)
async def dismiss_extras(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> None:
    """Hide the one-time "Complete your profile" card for good."""
    await _gate(db, user)
    career = await _career(db, user)
    career.answers = {**(career.answers or {}), EXTRAS_DISMISSED: True}
    await db.commit()
