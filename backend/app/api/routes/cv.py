"""CV upload + CV maker (Premium Career; app/services/cv.py).

GET  /api/cv              the learner's CV (or a starter built from their profile), theme, platform-verified extras
POST /api/cv/parse        upload a PDF/DOCX -> AI-extracted sections to review (nothing is saved)
POST /api/cv/apply        save reviewed sections as the CV, optionally update profile headline and skills
PUT  /api/cv              save edits / theme
POST /api/cv/improve      AI rewrite of one section's text
POST /api/cv/tailor       AI-tailored copy of the CV for a job (not saved)
"""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.cv_profile import CvProfile
from app.models.job import JobOpportunity, JobStatus
from app.models.student_profile import StudentProfile
from app.models.user import Role, User
from app.services.ai_providers import active_provider
from app.services.career_profile import career_context
from app.services.cv import CvError, auto_sections, extract_text, improve_text, normalise, parse_cv, tailor_cv
from app.services.job_assessments import _plain
from app.services.premium import has_premium
from app.services.site_features import get_site_features
from app.services.taxonomy import get_or_create_tags

router = APIRouter(prefix="/api/cv", tags=["cv"])

THEMES = {"modern", "classic", "minimal", "two-column"}


class CvRead(BaseModel):
    data: dict
    theme: str
    saved: bool
    source_file_name: str | None
    auto: dict


class CvSave(BaseModel):
    data: dict
    theme: str | None = None


class CvApply(BaseModel):
    data: dict
    source_file_name: str | None = Field(default=None, max_length=255)
    update_headline: bool = True
    add_skills: list[str] = []


class ImproveIn(BaseModel):
    text: str = Field(min_length=3, max_length=4000)
    kind: str = Field(default="bullets", max_length=40)


class TailorIn(BaseModel):
    job_slug: str


async def _gate(db: AsyncSession, user: User) -> None:
    if not (await get_site_features(db)).premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available")
    if not await has_premium(db, user):
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="The CV maker is part of Premium.")


async def _provider(db: AsyncSession):
    provider = await active_provider(db)
    if provider is None:
        raise HTTPException(status_code=503, detail="AI features aren't set up yet.")
    return provider


async def _profile(db: AsyncSession, user: User) -> StudentProfile | None:
    return await db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == user.id).options(selectinload(StudentProfile.skills))
    )


@router.get("", response_model=CvRead)
async def get_cv(user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)) -> CvRead:
    await _gate(db, user)
    auto = await auto_sections(db, user.id)
    cv = await db.scalar(select(CvProfile).where(CvProfile.user_id == user.id))
    if cv is not None:
        return CvRead(data=normalise(cv.data), theme=cv.theme, saved=True, source_file_name=cv.source_file_name, auto=auto)
    # Starter CV from what we already know.
    profile = await _profile(db, user)
    links = []
    if profile and profile.linkedin_url:
        links.append({"label": "LinkedIn", "url": profile.linkedin_url})
    if profile and profile.portfolio_url:
        links.append({"label": "Portfolio", "url": profile.portfolio_url})
    skills = list(dict.fromkeys(auto["verified_skills"] + [t.name for t in (profile.skills if profile else [])]))
    starter = normalise(
        {
            "full_name": user.name,
            "email": user.email,
            "phone": user.phone_number or "",
            "headline": (profile.headline if profile else "") or "",
            "links": links,
            "skills": skills,
            "certifications": auto["certifications"],
        }
    )
    return CvRead(data=starter, theme="modern", saved=False, source_file_name=None, auto=auto)


@router.post("/parse", dependencies=[Depends(rate_limit("cv-parse", 10, 3600))])
async def parse_upload(
    file: UploadFile = File(...),
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    await _gate(db, user)
    provider = await _provider(db)
    content = await file.read()
    try:
        text = extract_text(file.filename or "", content)
        parsed = await parse_cv(provider, text)
    except CvError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"parsed": parsed, "file_name": file.filename}


async def _save(db: AsyncSession, user: User, data: dict, theme: str | None, source: str | None = None) -> CvProfile:
    cv = await db.scalar(select(CvProfile).where(CvProfile.user_id == user.id))
    if cv is None:
        cv = CvProfile(user_id=user.id, data={}, theme="modern")
        db.add(cv)
    cv.data = normalise(data)
    if theme in THEMES:
        cv.theme = theme
    if source:
        cv.source_file_name = source
    return cv


@router.post("/apply", response_model=CvRead)
async def apply_parsed(
    payload: CvApply, user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> CvRead:
    await _gate(db, user)
    data = normalise(payload.data)
    auto = await auto_sections(db, user.id)
    # Keep WebMagic certificates and verified skills on the CV too.
    names = {c["name"] for c in data["certifications"]}
    data["certifications"] += [c for c in auto["certifications"] if c["name"] not in names]
    data["skills"] = list(dict.fromkeys(data["skills"] + auto["verified_skills"]))
    cv = await _save(db, user, data, None, payload.source_file_name)
    profile = await _profile(db, user)
    if profile is None:
        profile = StudentProfile(user_id=user.id, skills=[])
        db.add(profile)
    if payload.update_headline and data["headline"]:
        profile.headline = data["headline"][:255]
    if payload.add_skills:
        new_tags = await get_or_create_tags(db, [s for s in payload.add_skills if s.strip()][:40])
        existing = {t.id for t in profile.skills}
        profile.skills = list(profile.skills) + [t for t in new_tags if t.id not in existing]
    await db.commit()
    return CvRead(data=cv.data, theme=cv.theme, saved=True, source_file_name=cv.source_file_name, auto=auto)


@router.put("", response_model=CvRead)
async def save_cv(
    payload: CvSave, user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> CvRead:
    await _gate(db, user)
    cv = await _save(db, user, payload.data, payload.theme)
    await db.commit()
    return CvRead(
        data=cv.data, theme=cv.theme, saved=True, source_file_name=cv.source_file_name, auto=await auto_sections(db, user.id)
    )


@router.post("/improve", dependencies=[Depends(rate_limit("cv-ai", 60, 3600))])
async def improve(
    payload: ImproveIn, user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> dict:
    await _gate(db, user)
    try:
        return {"text": await improve_text(await _provider(db), payload.text, payload.kind)}
    except CvError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/tailor", dependencies=[Depends(rate_limit("cv-ai", 60, 3600))])
async def tailor(
    payload: TailorIn, user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> dict:
    await _gate(db, user)
    job = await db.scalar(
        select(JobOpportunity)
        .where(JobOpportunity.slug == payload.job_slug, JobOpportunity.status == JobStatus.PUBLISHED)
        .options(selectinload(JobOpportunity.tags))
    )
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    current = await get_cv(user, db)
    job_text = (
        f"Title: {job.title} at {job.company_name}\nRequired skills: {', '.join(t.name for t in job.tags)}\n"
        f"Description: {_plain(job.description)}"
    )
    try:
        result = await tailor_cv(await _provider(db), current.data, job_text, await career_context(db, user.id))
    except CvError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {**result, "job_title": job.title, "company_name": job.company_name, "theme": current.theme}
