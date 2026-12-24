"""Premium: skills profile and job matching (app/services/skills.py).

GET /api/career/skills                  the caller's verified + self-declared skills (free)
GET /api/career/matches                 jobs ranked by match score; a count-only teaser without Premium
GET /api/courses/{course_id}/career     jobs that use this course's skills (count free, list Premium)
GET /api/catalog/courses/{slug}/career  public: skills a course teaches + a teaser of jobs using them
GET /api/catalog/learning-paths/{slug}/jobs   public: roles a path leads to + matching jobs (PATH-08)
GET /api/catalog/certifications/{slug}/jobs   public: the same for a certification page

Everything else returns 404 while Premium is switched off; the two /jobs
endpoints still return the roles, with no jobs.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.services.site_features import require_feature
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.course import Course, CourseStatus
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathStatus
from app.models.user import Role, User
from app.services.career_profile import get_career_profile, job_fit_notes, preference_fit
from app.schemas.learning_path import JobRole
from app.services.path_jobs import MAX_EXAMPLE_JOBS, hiring_companies, match_path_jobs
from app.services.premium import has_premium
from app.services.site_features import get_site_features
from app.services.skills import (
    course_skill_keys,
    course_skill_names,
    courses_teaching,
    match_job,
    norm,
    published_jobs,
    user_skills,
)

router = APIRouter(prefix="/api", tags=["career"])


class SkillRead(BaseModel):
    name: str
    verified: bool
    sources: list[dict]


class MatchRead(BaseModel):
    job_id: UUID
    slug: str
    title: str
    company_name: str
    location: str | None
    work_mode: str
    employment_type: str
    score: int
    matched: list[str]
    missing: list[str]
    # {"skill": {"title", "url"}} -- a course that teaches each missing skill.
    gap_courses: dict[str, dict]
    # Looks like one of the learner's target roles (Premium onboarding).
    target_fit: bool = False
    # Pay below their expected CTC / asks for more experience (P4-01), when the job lists it.
    fit_notes: list[str] = []


class MatchesRead(BaseModel):
    premium: bool
    total_jobs: int
    good_matches: int  # jobs at >= 50%
    best_score: int
    matches: list[MatchRead]  # empty without Premium


class CourseCareerRead(BaseModel):
    course_id: UUID
    premium: bool
    job_count: int
    skill_count: int  # skills the course teaches; the lesson Careers tab shows when this or job_count > 0
    jobs: list[MatchRead]


async def _require_enabled(db: AsyncSession) -> None:
    if not (await get_site_features(db)).premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available")


@router.get("/career/skills", response_model=list[SkillRead])
async def my_skills(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> list[SkillRead]:
    await _require_enabled(db)
    skills = await user_skills(db, user.id)
    return sorted(
        (SkillRead(name=s.name, verified=s.verified, sources=s.sources) for s in skills.values()),
        key=lambda s: (not s.verified, s.name.lower()),
    )


async def _to_reads(db: AsyncSession, matches, answers: dict | None = None) -> list[MatchRead]:
    gaps = await courses_teaching(db, sorted({m for x in matches for m in x.missing}))
    return [
        MatchRead(
            job_id=x.job.id,
            slug=x.job.slug,
            title=x.job.title,
            company_name=x.job.company_name,
            location=x.job.location,
            work_mode=x.job.work_mode.value,
            employment_type=x.job.employment_type.value,
            score=x.score,
            matched=x.matched,
            missing=x.missing,
            gap_courses={m: gaps[m] for m in x.missing if m in gaps},
            target_fit=preference_fit(answers, x.job.title, x.job.location, x.job.work_mode.value),
            fit_notes=job_fit_notes(answers, x.job),
        )
        for x in matches
    ]


def rank_matches(matches, answers: dict | None) -> list:
    """Target-role jobs float up, without burying much better skill matches;
    jobs whose listed pay or experience doesn't suit them sink a little."""

    def key(m):
        fit = preference_fit(answers, m.job.title, m.job.location, m.job.work_mode.value)
        penalty = 15 * len(job_fit_notes(answers, m.job))
        return (-(m.score + (20 if fit else 0) - penalty), -len(m.matched))

    return sorted(matches, key=key)


@router.get("/career/matches", response_model=MatchesRead)
async def my_matches(
    limit: int = Query(default=50, ge=1, le=200),
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> MatchesRead:
    await _require_enabled(db)
    skills = await user_skills(db, user.id)
    career = await get_career_profile(db, user.id)
    answers = career.answers if career else None
    matches = rank_matches([match_job(job, skills) for job in await published_jobs(db)], answers)
    premium = await has_premium(db, user)
    return MatchesRead(
        premium=premium,
        total_jobs=len(matches),
        good_matches=sum(1 for m in matches if m.score >= 50),
        best_score=max((m.score for m in matches), default=0),
        matches=await _to_reads(db, matches[:limit], answers) if premium else [],
    )


@router.get("/courses/{course_id}/career", response_model=CourseCareerRead)
async def course_career(
    course_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CourseCareerRead:
    await _require_enabled(db)
    course = await db.get(Course, course_id, options=(selectinload(Course.tools), selectinload(Course.tags)))
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    keys = course_skill_keys(course)
    skills = await user_skills(db, user.id)
    related = [
        match_job(job, skills)
        for job in await published_jobs(db)
        if keys & {norm(t.name) for t in job.tags}
    ]
    related.sort(key=lambda m: -m.score)
    premium = await has_premium(db, user)
    return CourseCareerRead(
        course_id=course.id,
        premium=premium,
        job_count=len(related),
        skill_count=len(course_skill_names(course)),
        jobs=await _to_reads(db, related[:3]) if premium else [],
    )


class PublicJobRead(BaseModel):
    title: str
    company_name: str
    location: str | None
    work_mode: str


class PublicCourseCareerRead(BaseModel):
    skills: list[str]
    job_count: int
    jobs: list[PublicJobRead]  # up to 3, best skill overlap first


@router.get("/catalog/courses/{slug}/career", response_model=PublicCourseCareerRead, dependencies=[Depends(require_feature("courses"))])
async def public_course_career(slug: str, db: AsyncSession = Depends(get_db)) -> PublicCourseCareerRead:
    """Course page teaser: no auth, no slugs or apply links (job titles are public on the Jobs teaser)."""
    await _require_enabled(db)
    course = await db.scalar(
        select(Course)
        .where(Course.slug == slug, Course.status.in_((CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)))
        .options(selectinload(Course.tools), selectinload(Course.tags))
    )
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    keys = course_skill_keys(course)
    related = []
    for job in await published_jobs(db):
        overlap = len(keys & {norm(t.name) for t in job.tags})
        if overlap:
            related.append((overlap, job))
    related.sort(key=lambda x: -x[0])  # stable: newest first among equal overlap
    return PublicCourseCareerRead(
        skills=course_skill_names(course),
        job_count=len(related),
        jobs=[
            PublicJobRead(
                title=job.title, company_name=job.company_name, location=job.location, work_mode=job.work_mode.value
            )
            for _, job in related[:3]
        ],
    )


class PathJobsRead(BaseModel):
    roles: list[JobRole]
    job_count: int
    jobs: list[PublicJobRead]  # up to 3: title matches first, then most shared skills, then newest
    companies: list[str]  # up to 8 distinct, most matching jobs first


async def _path_jobs(db: AsyncSession, roles: list[dict], keywords: list[str], course_ids_query) -> PathJobsRead:
    """No slugs, apply links or emails, as on the course teaser."""
    valid_roles = []
    for r in roles or []:
        try:
            valid_roles.append(JobRole.model_validate(r))
        except ValueError:
            continue  # a hand-edited row that no longer validates is skipped, not a 500
    if not (await get_site_features(db)).premium_enabled:
        return PathJobsRead(roles=valid_roles, job_count=0, jobs=[], companies=[])
    courses = await db.scalars(
        select(Course)
        .where(Course.id.in_(course_ids_query), Course.status.in_((CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)))
        .options(selectinload(Course.tools), selectinload(Course.tags))
    )
    keys: set[str] = set()
    for course in courses:
        keys |= course_skill_keys(course)
    keys.discard("")
    matches = match_path_jobs(await published_jobs(db), keywords or [], keys)
    return PathJobsRead(
        roles=valid_roles,
        job_count=len(matches),
        jobs=[
            PublicJobRead(
                title=m.job.title,
                company_name=m.job.company_name,
                location=m.job.location,
                work_mode=m.job.work_mode.value,
            )
            for m in matches[:MAX_EXAMPLE_JOBS]
        ],
        companies=hiring_companies(matches),
    )


@router.get(
    "/catalog/learning-paths/{slug}/jobs", response_model=PathJobsRead, dependencies=[Depends(require_feature("courses"))]
)
async def public_learning_path_jobs(slug: str, db: AsyncSession = Depends(get_db)) -> PathJobsRead:
    path = await db.scalar(
        select(LearningPath).where(LearningPath.slug == slug, LearningPath.status == LearningPathStatus.PUBLISHED)
    )
    if path is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning path not found")
    return await _path_jobs(
        db,
        path.job_roles,
        path.job_keywords,
        select(LearningPathCourse.course_id).where(LearningPathCourse.learning_path_id == path.id),
    )


@router.get(
    "/catalog/certifications/{slug}/jobs", response_model=PathJobsRead, dependencies=[Depends(require_feature("courses"))]
)
async def public_certification_jobs(slug: str, db: AsyncSession = Depends(get_db)) -> PathJobsRead:
    cert = await db.scalar(
        select(Certification).where(Certification.slug == slug, Certification.status == CertificationStatus.PUBLISHED)
    )
    if cert is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification not found")
    return await _path_jobs(
        db,
        cert.job_roles,
        cert.job_keywords,
        select(CertificationCourse.course_id).where(CertificationCourse.certification_id == cert.id),
    )
