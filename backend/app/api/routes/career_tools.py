"""Premium Career: ATS check + cover letter per job, application tracker and
weekly job alerts, AI mock interviews (app/services/career_tools.py)."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.career_tools import APPLICATION_STATUSES, JobAlertPref, JobApplication, JobApplyKit, MockInterview
from app.models.cv_profile import CvProfile
from app.models.job import JobOpportunity, JobStatus
from app.models.saved_job import SavedJob
from app.models.user import Role, User
from app.services import career_tools as tools
from app.services.ai_providers import active_provider
from app.services.career_profile import career_context, get_career_profile
from app.services.cv import normalise
from app.services.premium import has_premium
from app.services.site_features import get_site_features

router = APIRouter(prefix="/api", tags=["career-tools"])
Learner = Depends(require_role(Role.ADMIN, Role.STUDENT))


async def _gate(db: AsyncSession, user: User) -> None:
    if not (await get_site_features(db)).premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available")
    if not await has_premium(db, user):
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="This is part of Premium.")


async def _provider(db: AsyncSession):
    provider = await active_provider(db)
    if provider is None:
        raise HTTPException(status_code=503, detail="AI features aren't set up yet.")
    return provider


async def _job(db: AsyncSession, slug: str) -> JobOpportunity:
    job = await db.scalar(
        select(JobOpportunity)
        .where(JobOpportunity.slug == slug, JobOpportunity.status == JobStatus.PUBLISHED)
        .options(selectinload(JobOpportunity.tags))
    )
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


async def _cv(db: AsyncSession, user: User) -> dict:
    cv = await db.scalar(select(CvProfile).where(CvProfile.user_id == user.id))
    if cv is None:
        raise HTTPException(status_code=409, detail="Create your CV first (CV Builder), then come back.")
    return normalise(cv.data)


async def _kit(db: AsyncSession, user: User, job: JobOpportunity) -> JobApplyKit:
    kit = await db.scalar(select(JobApplyKit).where(JobApplyKit.user_id == user.id, JobApplyKit.job_id == job.id))
    if kit is None:
        kit = JobApplyKit(user_id=user.id, job_id=job.id)
        db.add(kit)
    return kit


# ---------- ATS check + cover letter ----------


class ApplyKitOut(BaseModel):
    job_id: UUID
    has_cv: bool
    ats: dict | None
    ats_at: datetime | None
    cover_letter: str | None
    cover_tone: str | None
    cover_at: datetime | None
    application_status: str | None
    tones: list[str]


@router.get("/jobs/{slug}/apply-kit", response_model=ApplyKitOut)
async def apply_kit(slug: str, user: User = Learner, db: AsyncSession = Depends(get_db)) -> ApplyKitOut:
    await _gate(db, user)
    job = await _job(db, slug)
    kit = await db.scalar(select(JobApplyKit).where(JobApplyKit.user_id == user.id, JobApplyKit.job_id == job.id))
    app = await db.scalar(select(JobApplication).where(JobApplication.user_id == user.id, JobApplication.job_id == job.id))
    has_cv = await db.scalar(select(CvProfile.id).where(CvProfile.user_id == user.id)) is not None
    return ApplyKitOut(
        job_id=job.id,
        has_cv=has_cv,
        ats=kit.ats if kit else None,
        ats_at=kit.ats_at if kit else None,
        cover_letter=kit.cover_letter if kit else None,
        cover_tone=kit.cover_tone if kit else None,
        cover_at=kit.cover_at if kit else None,
        application_status=app.status if app else None,
        tones=list(tools.TONES),
    )


@router.post("/jobs/{slug}/ats-check", dependencies=[Depends(rate_limit("career-ai", 40, 3600))])
async def run_ats_check(slug: str, user: User = Learner, db: AsyncSession = Depends(get_db)) -> dict:
    await _gate(db, user)
    job = await _job(db, slug)
    cv = await _cv(db, user)
    try:
        result = await tools.ats_check(await _provider(db), cv, job)
    except tools.CareerToolError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    kit = await _kit(db, user, job)
    kit.ats = result
    kit.ats_at = datetime.now(timezone.utc)
    await db.commit()
    return {"ats": result, "ats_at": kit.ats_at}


class CoverIn(BaseModel):
    tone: str = Field(default="professional", max_length=32)


@router.post("/jobs/{slug}/cover-letter", dependencies=[Depends(rate_limit("career-ai", 40, 3600))])
async def write_cover_letter(slug: str, payload: CoverIn, user: User = Learner, db: AsyncSession = Depends(get_db)) -> dict:
    await _gate(db, user)
    job = await _job(db, slug)
    cv = await _cv(db, user)
    tone = payload.tone if payload.tone in tools.TONES else "professional"
    try:
        text = await tools.cover_letter(await _provider(db), cv, job, await career_context(db, user.id, "employer"), tone)
    except tools.CareerToolError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    kit = await _kit(db, user, job)
    kit.cover_letter = text
    kit.cover_tone = tone
    kit.cover_at = datetime.now(timezone.utc)
    await db.commit()
    return {"cover_letter": text, "cover_tone": tone, "cover_at": kit.cover_at}


class CoverSave(BaseModel):
    cover_letter: str = Field(max_length=6000)


@router.put("/jobs/{slug}/cover-letter")
async def save_cover_letter(slug: str, payload: CoverSave, user: User = Learner, db: AsyncSession = Depends(get_db)) -> dict:
    """Keeps the learner's own edits to the letter."""
    await _gate(db, user)
    job = await _job(db, slug)
    kit = await _kit(db, user, job)
    kit.cover_letter = payload.cover_letter
    kit.cover_at = datetime.now(timezone.utc)
    await db.commit()
    return {"saved": True}


# ---------- application tracker + alerts ----------


class ApplicationOut(BaseModel):
    job_id: UUID
    job_slug: str
    job_title: str
    company_name: str
    location: str | None
    job_open: bool
    status: str
    notes: str | None
    applied_at: datetime | None
    updated_at: datetime


class ApplicationsOut(BaseModel):
    items: list[ApplicationOut]
    alerts_enabled: bool
    statuses: list[str]


async def _backfill_saved(db: AsyncSession, user: User) -> None:
    saved = set(await db.scalars(select(SavedJob.job_id).where(SavedJob.user_id == user.id)))
    have = set(await db.scalars(select(JobApplication.job_id).where(JobApplication.user_id == user.id)))
    for job_id in saved - have:
        db.add(JobApplication(user_id=user.id, job_id=job_id, status="SAVED"))
    if saved - have:
        await db.commit()


@router.get("/applications", response_model=ApplicationsOut)
async def list_applications(user: User = Learner, db: AsyncSession = Depends(get_db)) -> ApplicationsOut:
    await _gate(db, user)
    await _backfill_saved(db, user)
    rows = (
        await db.execute(
            select(JobApplication, JobOpportunity)
            .join(JobOpportunity, JobOpportunity.id == JobApplication.job_id)
            .where(JobApplication.user_id == user.id)
            .order_by(JobApplication.updated_at.desc())
        )
    ).all()
    pref = await db.get(JobAlertPref, user.id)
    return ApplicationsOut(
        items=[
            ApplicationOut(
                job_id=job.id, job_slug=job.slug, job_title=job.title, company_name=job.company_name,
                location=job.location, job_open=job.status == JobStatus.PUBLISHED, status=app.status,
                notes=app.notes, applied_at=app.applied_at, updated_at=app.updated_at,
            )
            for app, job in rows
        ],
        alerts_enabled=pref.enabled if pref else True,
        statuses=list(APPLICATION_STATUSES),
    )


class AlertsIn(BaseModel):
    enabled: bool


@router.put("/applications/alerts")
async def set_alerts(payload: AlertsIn, user: User = Learner, db: AsyncSession = Depends(get_db)) -> dict:
    await _gate(db, user)
    pref = await db.get(JobAlertPref, user.id)
    if pref is None:
        pref = JobAlertPref(user_id=user.id)
        db.add(pref)
    pref.enabled = payload.enabled
    await db.commit()
    return {"enabled": pref.enabled}


class ApplicationIn(BaseModel):
    status: str
    notes: str | None = Field(default=None, max_length=4000)


@router.put("/applications/{job_id}")
async def set_application(job_id: UUID, payload: ApplicationIn, user: User = Learner, db: AsyncSession = Depends(get_db)) -> dict:
    await _gate(db, user)
    if payload.status not in APPLICATION_STATUSES:
        raise HTTPException(status_code=400, detail="Unknown status")
    job = await db.get(JobOpportunity, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    app = await db.scalar(select(JobApplication).where(JobApplication.user_id == user.id, JobApplication.job_id == job_id))
    if app is None:
        app = JobApplication(user_id=user.id, job_id=job_id)
        db.add(app)
    app.status = payload.status
    if payload.notes is not None:
        app.notes = payload.notes.strip() or None
    if payload.status != "SAVED" and app.applied_at is None:
        app.applied_at = datetime.now(timezone.utc)
    # Keep the bookmark in step so the job shows as saved on the Jobs page.
    if not await db.scalar(select(SavedJob.id).where(SavedJob.user_id == user.id, SavedJob.job_id == job_id)):
        db.add(SavedJob(user_id=user.id, job_id=job_id))
    await db.commit()
    return {"status": app.status}


@router.delete("/applications/{job_id}", status_code=204)
async def remove_application(job_id: UUID, user: User = Learner, db: AsyncSession = Depends(get_db)) -> None:
    await _gate(db, user)
    for model in (JobApplication, SavedJob):
        row = await db.scalar(select(model).where(model.user_id == user.id, model.job_id == job_id))
        if row is not None:
            await db.delete(row)
    await db.commit()


# ---------- mock interviews ----------


class InterviewOut(BaseModel):
    model_config = {"from_attributes": True}
    id: UUID
    role_title: str
    job_slug: str | None = None
    status: str
    questions: list[dict]
    answers: list[dict]
    overall_score: int | None
    summary: str | None
    strengths: list[str]
    improvements: list[str]
    created_at: datetime
    completed_at: datetime | None


class InterviewListItem(BaseModel):
    id: UUID
    role_title: str
    status: str
    answered: int
    total: int
    overall_score: int | None
    created_at: datetime


def _interview_out(iv: MockInterview, slug: str | None) -> InterviewOut:
    out = InterviewOut.model_validate(iv)
    out.job_slug = slug
    # Model answers stay hidden until the learner has answered that question.
    out.questions = [
        {"skill": q.get("skill", ""), "question": q["question"], **({"good_answer": q.get("good_answer", "")} if i < len(iv.answers) else {})}
        for i, q in enumerate(iv.questions)
    ]
    return out


async def _interview(db: AsyncSession, user: User, iid: UUID) -> MockInterview:
    iv = await db.get(MockInterview, iid)
    if iv is None or iv.user_id != user.id:
        raise HTTPException(status_code=404, detail="Interview not found")
    return iv


async def _slug(db: AsyncSession, job_id) -> str | None:
    return await db.scalar(select(JobOpportunity.slug).where(JobOpportunity.id == job_id)) if job_id else None


@router.get("/interviews")
async def list_interviews(user: User = Learner, db: AsyncSession = Depends(get_db)) -> dict:
    await _gate(db, user)
    rows = list(
        await db.scalars(select(MockInterview).where(MockInterview.user_id == user.id).order_by(MockInterview.created_at.desc()).limit(50))
    )
    profile = await get_career_profile(db, user.id)
    return {
        "items": [
            InterviewListItem(
                id=iv.id, role_title=iv.role_title, status=iv.status, answered=len(iv.answers),
                total=len(iv.questions), overall_score=iv.overall_score, created_at=iv.created_at,
            )
            for iv in rows
        ],
        "target_roles": (profile.answers.get("target_roles") if profile else None) or [],
    }


class InterviewStart(BaseModel):
    job_slug: str | None = Field(default=None, max_length=255)
    role: str | None = Field(default=None, max_length=200)


@router.post("/interviews", response_model=InterviewOut, dependencies=[Depends(rate_limit("interview-start", 10, 3600))])
async def start(payload: InterviewStart, user: User = Learner, db: AsyncSession = Depends(get_db)) -> InterviewOut:
    await _gate(db, user)
    job = await _job(db, payload.job_slug) if payload.job_slug else None
    role = (f"{job.title} at {job.company_name}" if job else (payload.role or "").strip())
    if len(role) < 3:
        raise HTTPException(status_code=400, detail="Type the role you want to practise for.")
    provider = await active_provider(db)
    try:
        questions = await tools.start_interview(db, provider, role, job, await career_context(db, user.id))
    except tools.CareerToolError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    iv = MockInterview(user_id=user.id, job_id=job.id if job else None, role_title=role[:255], questions=questions, answers=[])
    db.add(iv)
    await db.commit()
    await db.refresh(iv)
    return _interview_out(iv, job.slug if job else None)


@router.get("/interviews/{iid}", response_model=InterviewOut)
async def get_interview(iid: UUID, user: User = Learner, db: AsyncSession = Depends(get_db)) -> InterviewOut:
    await _gate(db, user)
    iv = await _interview(db, user, iid)
    return _interview_out(iv, await _slug(db, iv.job_id))


class AnswerIn(BaseModel):
    answer: str = Field(min_length=1, max_length=5000)


@router.post("/interviews/{iid}/answer", response_model=InterviewOut, dependencies=[Depends(rate_limit("career-ai", 40, 3600))])
async def answer(iid: UUID, payload: AnswerIn, user: User = Learner, db: AsyncSession = Depends(get_db)) -> InterviewOut:
    await _gate(db, user)
    iv = await _interview(db, user, iid)
    if iv.status != "in_progress":
        raise HTTPException(status_code=409, detail="This interview is finished.")
    index = len(iv.answers)
    if index >= len(iv.questions):
        raise HTTPException(status_code=409, detail="All questions are answered.")
    provider = await _provider(db)
    try:
        scored = await tools.score_answer(provider, iv, index, payload.answer.strip())
    except tools.CareerToolError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    iv.answers = [*iv.answers, scored]  # reassign so the JSON column is saved
    if len(iv.answers) >= len(iv.questions):
        await tools.finish_interview(provider, iv)
    await db.commit()
    await db.refresh(iv)
    return _interview_out(iv, await _slug(db, iv.job_id))


@router.post("/interviews/{iid}/finish", response_model=InterviewOut)
async def finish_early(iid: UUID, user: User = Learner, db: AsyncSession = Depends(get_db)) -> InterviewOut:
    """Ends the interview with the questions answered so far."""
    await _gate(db, user)
    iv = await _interview(db, user, iid)
    if iv.status == "in_progress":
        if not iv.answers:
            await db.delete(iv)
            await db.commit()
            raise HTTPException(status_code=410, detail="Interview discarded (no answers yet).")
        iv.questions = iv.questions[: len(iv.answers)]
        await tools.finish_interview(await _provider(db), iv)
        await db.commit()
        await db.refresh(iv)
    return _interview_out(iv, await _slug(db, iv.job_id))
