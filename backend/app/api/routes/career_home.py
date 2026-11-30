"""Career home (P4-02): one read for /student/career/home.

GET /api/career/home  Premium only (402 otherwise; 404 while Premium is off)

Returns the top 3 matched jobs, the next mock interview to practise (a weak
area from onboarding, else a skill the top job asks for that they lack),
applications by stage with follow-ups due, the latest mock-test result, and
the onboarding state the page needs (the "Complete your profile" card).
The CV score is worked out on the page from GET /api/cv (frontend
lib/cv.ts cvChecks), so the two never disagree.

No verified skills yet (P6-09): every score would read 0%, so jobs are
ranked by role fit instead (target role first, then jobs whose pay and
experience suit them, then the fewest skills to learn) and the page gets
`skills_to_learn`, the skills those jobs ask for most, each with a course
that teaches it when there is one.
"""

from collections import Counter

from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.routes.career import MatchRead, _to_reads, rank_matches
from app.core.deps import require_role
from app.database import get_db
from app.models.career_tools import APPLICATION_STATUSES, JobApplication, MockInterview
from app.models.cv_profile import CvProfile
from app.models.job import JobOpportunity
from app.models.mock_test import MockAttempt, MockExam, MockTestPack
from app.models.user import Role, User
from app.services.career_profile import extras_needed, get_career_profile, job_fit_notes, preference_fit, weak_area_list
from app.services.premium import has_premium
from app.services.site_features import get_site_features
from app.services.skills import courses_teaching, match_job, published_jobs, user_skills

router = APIRouter(prefix="/api", tags=["career-home"])

# Same gap as the Premium follow-up nudge (premium_notifications.FOLLOWUP_AFTER).
FOLLOW_UP_AFTER = timedelta(days=7)
SKILLS_TO_LEARN = 8
SKILLS_FROM_JOBS = 10  # skills to learn come from this many best-fitting jobs


class SkillToLearn(BaseModel):
    name: str
    jobs: int  # how many of the best-fitting jobs ask for it
    course_title: str | None = None
    course_url: str | None = None


class InterviewNext(BaseModel):
    role: str | None
    focus: str | None
    # "weak_area" (they said so), "missing" (their top match asks for it) or None
    focus_reason: str | None
    in_progress_id: UUID | None = None
    in_progress_role: str | None = None
    answered: int = 0
    total: int = 0
    latest_id: UUID | None = None
    latest_role: str | None = None
    latest_score: int | None = None
    completed: int = 0


class FollowUp(BaseModel):
    job_id: UUID
    job_slug: str
    job_title: str
    company_name: str
    applied_at: datetime
    days: int


class ApplicationsSummary(BaseModel):
    counts: dict[str, int]
    total: int
    follow_ups: list[FollowUp]


class Readiness(BaseModel):
    attempt_id: UUID
    certification: str
    certification_slug: str
    exam_title: str
    percent: int
    pass_percent: int
    passed: bool
    weakest_domain: str | None
    submitted_at: datetime


class CareerHome(BaseModel):
    target_roles: list[str]
    onboarding_completed: bool
    extras_needed: bool
    top_jobs: list[MatchRead]
    good_matches: int
    total_jobs: int
    has_cv: bool
    interview: InterviewNext
    applications: ApplicationsSummary
    readiness: Readiness | None
    # P6-09: False until a course certificate (or passed exam) verifies a skill;
    # jobs are then ranked by role fit and skills_to_learn is filled.
    has_verified_skills: bool = True
    skills_to_learn: list[SkillToLearn] = []


def rank_by_fit(matches, answers: dict | None) -> list:
    """Without verified skills every score is 0, so rank by role fit: target
    role first, then no pay/experience mismatch, then fewest skills to learn."""

    def key(m):
        fit = preference_fit(answers, m.job.title, m.job.location, m.job.work_mode.value)
        return (not fit, len(job_fit_notes(answers, m.job)), len(m.missing) or 99, -m.score)

    return sorted(matches, key=key)


async def skills_to_learn(db: AsyncSession, ranked: list) -> list[SkillToLearn]:
    counts: Counter[str] = Counter()
    first_seen: dict[str, int] = {}
    for m in ranked[:SKILLS_FROM_JOBS]:
        for name in m.missing:
            counts[name] += 1
            first_seen.setdefault(name, len(first_seen))
    names = sorted(counts, key=lambda n: (-counts[n], first_seen[n]))[:SKILLS_TO_LEARN]
    courses = await courses_teaching(db, names)
    return [
        SkillToLearn(
            name=n, jobs=counts[n], course_title=(courses.get(n) or {}).get("title"), course_url=(courses.get(n) or {}).get("url")
        )
        for n in names
    ]


async def _applications(db: AsyncSession, user: User, now: datetime) -> ApplicationsSummary:
    rows = (
        await db.execute(
            select(JobApplication, JobOpportunity)
            .join(JobOpportunity, JobOpportunity.id == JobApplication.job_id)
            .where(JobApplication.user_id == user.id)
        )
    ).all()
    counts = {s: 0 for s in APPLICATION_STATUSES}
    follow_ups: list[FollowUp] = []
    for app, job in rows:
        counts[app.status] = counts.get(app.status, 0) + 1
        # Applied a week ago or more and still waiting: time to follow up.
        if app.status == "APPLIED" and app.applied_at and now - app.applied_at >= FOLLOW_UP_AFTER:
            follow_ups.append(
                FollowUp(
                    job_id=job.id, job_slug=job.slug, job_title=job.title, company_name=job.company_name,
                    applied_at=app.applied_at, days=(now - app.applied_at).days,
                )
            )
    follow_ups.sort(key=lambda f: f.applied_at)
    return ApplicationsSummary(counts=counts, total=len(rows), follow_ups=follow_ups[:3])


async def _interview(db: AsyncSession, user: User, role: str | None, focus: str | None, reason: str | None) -> InterviewNext:
    rows = list(
        await db.scalars(
            select(MockInterview).where(MockInterview.user_id == user.id).order_by(MockInterview.created_at.desc()).limit(20)
        )
    )
    out = InterviewNext(role=role, focus=focus, focus_reason=reason if focus else None)
    open_iv = next((iv for iv in rows if iv.status == "in_progress"), None)
    if open_iv is not None:
        out.in_progress_id, out.in_progress_role = open_iv.id, open_iv.role_title
        out.answered, out.total = len(open_iv.answers), len(open_iv.questions)
    done = [iv for iv in rows if iv.status == "completed"]
    out.completed = len(done)
    latest = next((iv for iv in done if iv.overall_score is not None), None)
    if latest is not None:
        out.latest_id, out.latest_role, out.latest_score = latest.id, latest.role_title, latest.overall_score
    return out


async def _readiness(db: AsyncSession, user: User) -> Readiness | None:
    attempt = await db.scalar(
        select(MockAttempt)
        .where(MockAttempt.user_id == user.id, MockAttempt.submitted_at.is_not(None), MockAttempt.percent.is_not(None))
        .order_by(MockAttempt.submitted_at.desc())
        .limit(1)
        .options(selectinload(MockAttempt.exam).selectinload(MockExam.pack).selectinload(MockTestPack.certification))
    )
    if attempt is None or attempt.exam is None or attempt.exam.pack is None:
        return None
    pack = attempt.exam.pack
    weakest = None
    scored = [d for d in attempt.domain_results or [] if d.get("total")]
    if scored:
        low = min(scored, key=lambda d: d["correct"] / d["total"])
        if low["correct"] < low["total"]:
            weakest = str(low.get("domain") or "") or None
    return Readiness(
        attempt_id=attempt.id,
        certification=pack.certification.title if pack.certification else pack.exam_code,
        certification_slug=pack.certification.slug if pack.certification else "",
        exam_title=attempt.exam.title,
        percent=attempt.percent or 0,
        pass_percent=pack.pass_percent,
        passed=bool(attempt.passed),
        weakest_domain=weakest,
        submitted_at=attempt.submitted_at,
    )


@router.get("/career/home", response_model=CareerHome)
async def career_home(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> CareerHome:
    if not (await get_site_features(db)).premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available")
    if not await has_premium(db, user):
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="Career home is part of Premium.")
    now = datetime.now(timezone.utc)
    career = await get_career_profile(db, user.id)
    answers = (career.answers if career else None) or {}

    skills = await user_skills(db, user.id)
    verified = any(s.verified for s in skills.values())
    matches = [match_job(job, skills) for job in await published_jobs(db)]
    ranked = rank_matches(matches, answers) if verified else rank_by_fit(matches, answers)
    top = ranked[:3]

    roles = [str(r) for r in answers.get("target_roles") or []]
    weak = weak_area_list(answers)
    focus, reason = (weak[0], "weak_area") if weak else (None, None)
    if focus is None and top and top[0].missing:
        focus, reason = top[0].missing[0], "missing"
    role = roles[0] if roles else (top[0].job.title if top else None)

    has_cv = bool(await db.scalar(select(func.count()).select_from(CvProfile).where(CvProfile.user_id == user.id)))
    return CareerHome(
        target_roles=roles,
        onboarding_completed=bool(career and career.completed_at),
        # The one-time card is for learners; OnboardingNudge leaves admins out too.
        extras_needed=user.role != Role.ADMIN and extras_needed(career),
        top_jobs=await _to_reads(db, top, answers),
        good_matches=sum(1 for m in ranked if m.score >= 50),
        total_jobs=len(ranked),
        has_cv=has_cv,
        interview=await _interview(db, user, role, focus, reason),
        applications=await _applications(db, user, now),
        readiness=await _readiness(db, user),
        has_verified_skills=verified,
        skills_to_learn=[] if verified else await skills_to_learn(db, ranked),
    )
