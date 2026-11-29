"""Verified skills and job matching (Premium Career).

A learner's skills come from:
- courses they completed (a course certificate was issued): the course's
  tools (kind TOOL) and tags, marked verified;
- certification mock exams they passed: the certification's tools and tags,
  marked verified;
- skills they added to their profile themselves: unverified.

Jobs list required skills as tags. Matching compares normalised names (with
a few common aliases), so "K8s" on a job matches the "Kubernetes" tool on a
course. Score = verified matches count fully, self-declared ones half.
"""

import re
from dataclasses import dataclass, field

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.certificate import Certificate, CertificateStatus
from app.models.certification import Certification
from app.models.course import Course, CourseStatus
from app.models.job import JobOpportunity
from app.models.mock_test import MockAttempt, MockExam, MockTestPack
from app.models.student_profile import StudentProfile
from app.models.taxonomy import ToolKind

ALIASES = {
    "k8s": "kubernetes",
    "amazon web services": "aws",
    "microsoft azure": "azure",
    "gcp": "google cloud",
    "google cloud platform": "google cloud",
    "js": "javascript",
    "ts": "typescript",
    "postgres": "postgresql",
    "golang": "go",
    "ci/cd": "cicd",
    "ci cd": "cicd",
    "gen ai": "generative ai",
    "genai": "generative ai",
    "llms": "llm",
    "large language models": "llm",
    "iac": "infrastructure as code",
    "gh actions": "github actions",
}


def norm(name: str) -> str:
    key = re.sub(r"\s+", " ", name.strip().lower().replace("-", " "))
    return ALIASES.get(key, key)


@dataclass
class Skill:
    name: str
    verified: bool = False
    sources: list[dict] = field(default_factory=list)


def _course_skill_names(course: Course) -> list[str]:
    return [t.name for t in course.tools if t.kind == ToolKind.TOOL] + [t.name for t in course.tags]


async def user_skills(db: AsyncSession, user_id) -> dict[str, Skill]:
    skills: dict[str, Skill] = {}

    def add(name: str, verified: bool, source: dict | None) -> None:
        key = norm(name)
        if not key:
            return
        s = skills.setdefault(key, Skill(name=name))
        if verified:
            s.verified = True
        if source and source not in s.sources:
            s.sources.append(source)

    certs = await db.scalars(
        select(Certificate)
        .where(
            Certificate.user_id == user_id,
            Certificate.status == CertificateStatus.ISSUED,
            Certificate.course_id.is_not(None),
        )
        .options(selectinload(Certificate.course).selectinload(Course.tools), selectinload(Certificate.course).selectinload(Course.tags))
    )
    for cert in certs:
        if cert.course is None:
            continue
        src = {"kind": "course", "title": cert.course.title, "url": f"/courses/{cert.course.slug}"}
        for n in _course_skill_names(cert.course):
            add(n, True, src)

    passed_ids = (
        select(MockTestPack.certification_id)
        .join(MockExam, MockExam.pack_id == MockTestPack.id)
        .join(MockAttempt, MockAttempt.exam_id == MockExam.id)
        .where(MockAttempt.user_id == user_id, MockAttempt.passed.is_(True))
    )
    passed = await db.scalars(
        select(Certification)
        .where(Certification.id.in_(passed_ids))
        .options(selectinload(Certification.tools), selectinload(Certification.tags))
    )
    for certification in passed:
        src = {"kind": "mock_test", "title": f"Passed {certification.title} mock exam", "url": f"/mock-tests/{certification.slug}"}
        for t in certification.tools:
            add(t.name, True, src)
        for t in certification.tags:
            add(t.name, True, src)

    profile = await db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == user_id).options(selectinload(StudentProfile.skills))
    )
    if profile is not None:
        for t in profile.skills:
            add(t.name, False, None)
    return skills


async def skills_for_users(db: AsyncSession, user_ids, keys: set[str] | None = None) -> dict:
    """user_skills for many learners in a few set-based queries (job-match
    alerts, P2-23): {user_id: {normalised key: verified}}. With `keys`, only
    those skills are kept (the tags of the jobs being matched). Same sources
    and rules as user_skills, without the per-skill source list."""
    out: dict = {}
    ids = list(dict.fromkeys(user_ids))
    if not ids:
        return out

    def add(user_id, name: str, verified: bool) -> None:
        key = norm(name)
        if not key or (keys is not None and key not in keys):
            return
        mine = out.setdefault(user_id, {})
        mine[key] = mine.get(key, False) or verified

    for start in range(0, len(ids), 5000):
        chunk = ids[start : start + 5000]
        cert_rows = (
            await db.execute(
                select(Certificate.user_id, Certificate.course_id)
                .where(
                    Certificate.user_id.in_(chunk),
                    Certificate.status == CertificateStatus.ISSUED,
                    Certificate.course_id.is_not(None),
                )
                .distinct()
            )
        ).all()
        course_ids = {cid for _, cid in cert_rows}
        course_names: dict = {}
        if course_ids:
            for course in await db.scalars(
                select(Course).where(Course.id.in_(course_ids)).options(selectinload(Course.tools), selectinload(Course.tags))
            ):
                course_names[course.id] = _course_skill_names(course)
        for uid, cid in cert_rows:
            for n in course_names.get(cid, []):
                add(uid, n, True)

        passed_rows = (
            await db.execute(
                select(MockAttempt.user_id, MockTestPack.certification_id)
                .join(MockExam, MockExam.id == MockAttempt.exam_id)
                .join(MockTestPack, MockTestPack.id == MockExam.pack_id)
                .where(MockAttempt.user_id.in_(chunk), MockAttempt.passed.is_(True), MockTestPack.certification_id.is_not(None))
                .distinct()
            )
        ).all()
        cert_ids = {cid for _, cid in passed_rows}
        certification_names: dict = {}
        if cert_ids:
            for certification in await db.scalars(
                select(Certification)
                .where(Certification.id.in_(cert_ids))
                .options(selectinload(Certification.tools), selectinload(Certification.tags))
            ):
                certification_names[certification.id] = [t.name for t in certification.tools] + [
                    t.name for t in certification.tags
                ]
        for uid, cid in passed_rows:
            for n in certification_names.get(cid, []):
                add(uid, n, True)

        for profile in await db.scalars(
            select(StudentProfile).where(StudentProfile.user_id.in_(chunk)).options(selectinload(StudentProfile.skills))
        ):
            for t in profile.skills:
                add(profile.user_id, t.name, False)
    return out


@dataclass
class JobMatch:
    job: JobOpportunity
    score: int
    matched: list[str]
    missing: list[str]


def match_job(job: JobOpportunity, skills: dict[str, Skill]) -> JobMatch:
    required = {norm(t.name): t.name for t in job.tags}
    if not required:
        return JobMatch(job, 0, [], [])
    points, matched, missing = 0.0, [], []
    for key, name in required.items():
        s = skills.get(key)
        if s is None:
            missing.append(name)
        else:
            matched.append(name)
            points += 1 if s.verified else 0.5
    return JobMatch(job, round(100 * points / len(required)), matched, missing)


async def published_jobs(db: AsyncSession) -> list[JobOpportunity]:
    from app.models.job import JobStatus

    return list(
        await db.scalars(
            select(JobOpportunity)
            .where(JobOpportunity.status == JobStatus.PUBLISHED)
            .options(selectinload(JobOpportunity.tags))
            .order_by(JobOpportunity.created_at.desc())
        )
    )


async def courses_teaching(db: AsyncSession, skill_names: list[str]) -> dict[str, dict]:
    """For each missing skill, one published course that teaches it."""
    wanted = {norm(n): n for n in skill_names}
    if not wanted:
        return {}
    courses = await db.scalars(
        select(Course)
        .where(Course.status == CourseStatus.PUBLISHED)
        .options(selectinload(Course.tools), selectinload(Course.tags))
    )
    out: dict[str, dict] = {}
    for c in courses:
        for n in _course_skill_names(c):
            key = norm(n)
            if key in wanted and wanted[key] not in out:
                out[wanted[key]] = {"title": c.title, "url": f"/courses/{c.slug}"}
    return out


def course_skill_keys(course: Course) -> set[str]:
    return {norm(n) for n in _course_skill_names(course)}


def course_skill_names(course: Course) -> list[str]:
    """Display names of the skills a course teaches, one per normalised key, in course order."""
    seen: dict[str, str] = {}
    for n in _course_skill_names(course):
        key = norm(n)
        if key and key not in seen:
            seen[key] = n.strip()
    return list(seen.values())
