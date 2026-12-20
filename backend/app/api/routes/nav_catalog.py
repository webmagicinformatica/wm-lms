"""Data for the site header's "Learn" mega menu (frontend components/site-nav.tsx).

One public, cached call instead of five catalog calls on every page view.
Only things a visitor can open today are counted and listed: published
courses, published paths/tracks with at least one published course, and
certification tracks with courses or published mock tests.
"""

from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.public_cache import cached
from app.core.access import courses_hidden
from app.database import get_db
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.course import Course, CourseStatus, Section
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.lab import CourseLabAttachment, Lab
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus
from app.models.mock_test import MockTestPack
from app.models.taxonomy import Category
from app.schemas.nav_catalog import NavCatalogRead, NavCategory, NavCertification, NavCourse, NavTrack
from app.services.enrollment_stats import learning_path_learner_counts
from app.services.course_progress import loaded_course_totals

router = APIRouter(prefix="/api", tags=["site-content"])

TOP_CATEGORIES = 6
TOP_TRACKS = 5
TOP_COURSES = 4
# Longer than the settings cache: the catalog changes rarely, and the
# frontend caches this response for a few minutes on top of it.
TTL_SECONDS = 120.0

PUBLISHED_COURSE = Course.status == CourseStatus.PUBLISHED


def _one_line(text: str | None, limit: int = 90) -> str | None:
    if not text:
        return None
    line = " ".join(text.split())
    return line if len(line) <= limit else line[: limit - 1].rsplit(" ", 1)[0] + "…"


async def _first_course_images(db: AsyncSession, path_ids: list[UUID]) -> dict[UUID, str]:
    """Cover image for tracks without their own: the first course image in the track."""
    if not path_ids:
        return {}
    rows = await db.execute(
        select(LearningPathCourse.learning_path_id, Course.thumbnail_url)
        .join(Course, Course.id == LearningPathCourse.course_id)
        .where(
            LearningPathCourse.learning_path_id.in_(path_ids),
            PUBLISHED_COURSE,
            Course.thumbnail_url.is_not(None),
        )
        .order_by(LearningPathCourse.learning_path_id, LearningPathCourse.order)
    )
    out: dict[UUID, str] = {}
    for path_id, url in rows.all():
        out.setdefault(path_id, url)
    return out


async def _tracks(db: AsyncSession, kind: LearningPathKind) -> tuple[int, list[NavTrack]]:
    rows = (
        await db.execute(
            select(LearningPath, func.count(Course.id))
            .join(LearningPathCourse, LearningPathCourse.learning_path_id == LearningPath.id)
            .join(Course, (Course.id == LearningPathCourse.course_id) & PUBLISHED_COURSE)
            .where(LearningPath.status == LearningPathStatus.PUBLISHED, LearningPath.kind == kind)
            .group_by(LearningPath.id)
            .order_by(LearningPath.created_at.desc())
        )
    ).all()
    learners = await learning_path_learner_counts(db, [p.id for p, _ in rows])
    # Most-followed first; newest first among equals (sorted() is stable).
    top = sorted(rows, key=lambda r: -learners.get(r[0].id, 0))[:TOP_TRACKS]
    covers = await _first_course_images(db, [p.id for p, _ in top if not p.thumbnail_url])
    return len(rows), [
        NavTrack(
            title=p.title,
            slug=p.slug,
            summary=_one_line((p.outcomes or [None])[0] or p.description),
            image_url=p.thumbnail_url or covers.get(p.id),
            course_count=count,
        )
        for p, count in top
    ]


async def _load(db: AsyncSession) -> NavCatalogRead:
    course_count = await db.scalar(select(func.count()).select_from(Course).where(PUBLISHED_COURSE)) or 0

    # Same rule as /catalog/courses?practice_labs=1.
    practice_lab_course_count = (
        await db.scalar(
            select(func.count())
            .select_from(Course)
            .where(
                PUBLISHED_COURSE,
                Course.id.in_(
                    select(CourseLabAttachment.course_id)
                    .join(Lab, Lab.id == CourseLabAttachment.lab_id)
                    .where(Lab.simulator.is_not(None))
                ),
            )
        )
        or 0
    )

    enrolled = func.count(Enrollment.id)
    popular = list(
        await db.scalars(
            select(Course)
            .outerjoin(
                Enrollment,
                (Enrollment.course_id == Course.id) & (Enrollment.status == EnrollmentStatus.ACTIVE),
            )
            .where(PUBLISHED_COURSE)
            .group_by(Course.id)
            .order_by(enrolled.desc(), Course.created_at.desc())
            .limit(TOP_COURSES)
            .options(
                selectinload(Course.sections).selectinload(Section.lesson_links),
                selectinload(Course.sections).selectinload(Section.quiz_links),
                selectinload(Course.lab_attachments),
            )
        )
    )

    course_n = func.count(Course.id)
    category_rows = (
        await db.execute(
            select(Category, course_n)
            .join(Course, (Course.category_id == Category.id) & PUBLISHED_COURSE)
            .group_by(Category.id)
            .order_by(course_n.desc(), Category.name)
            .limit(TOP_CATEGORIES)
        )
    ).all()

    career_track_count, career_tracks = await _tracks(db, LearningPathKind.CAREER_TRACK)
    learning_path_count, learning_paths = await _tracks(db, LearningPathKind.TECHNOLOGY)

    cert_course_counts: dict[UUID, int] = dict(
        (
            await db.execute(
                select(CertificationCourse.certification_id, func.count(Course.id))
                .join(Course, (Course.id == CertificationCourse.course_id) & PUBLISHED_COURSE)
                .group_by(CertificationCourse.certification_id)
            )
        ).all()
    )
    with_mocks = set(
        await db.scalars(select(MockTestPack.certification_id).where(MockTestPack.is_published.is_(True)))
    )
    certs = await db.scalars(
        select(Certification)
        .where(Certification.status == CertificationStatus.PUBLISHED)
        .order_by(Certification.title)
        .options(selectinload(Certification.tools))
    )
    certifications = [
        NavCertification(
            title=c.title,
            slug=c.slug,
            cert_names=[t.name for t in c.cert_items],
            icon_url=next((t.icon_url for t in c.cert_items if t.icon_url), None),
            course_count=cert_course_counts.get(c.id, 0),
            has_mock_tests=c.id in with_mocks,
        )
        for c in certs
        if cert_course_counts.get(c.id, 0) > 0 or c.id in with_mocks
    ]

    return NavCatalogRead(
        course_count=course_count,
        practice_lab_course_count=practice_lab_course_count,
        popular_courses=[
            NavCourse(
                id=c.id,
                title=c.title,
                slug=c.slug,
                image_url=c.thumbnail_url,
                **_item_counts(c),
            )
            for c in popular
        ],
        categories=[
            NavCategory(id=cat.id, name=cat.name, slug=cat.slug, course_count=n) for cat, n in category_rows
        ],
        career_track_count=career_track_count,
        career_tracks=career_tracks,
        learning_path_count=learning_path_count,
        learning_paths=learning_paths,
        certifications=certifications,
        mock_test_count=len(with_mocks),
    )


def _item_counts(course: Course) -> dict[str, int]:
    totals = loaded_course_totals(course)
    return {"lesson_count": totals.lessons, "lab_count": totals.labs, "quiz_count": totals.quizzes}


@router.get("/public/nav-catalog", response_model=NavCatalogRead)
async def get_nav_catalog(db: AsyncSession = Depends(get_db)) -> NavCatalogRead:
    nav = await cached("nav-catalog", lambda: _load(db), ttl=TTL_SECONDS)
    if await courses_hidden(db):
        # P6-22: no courses, paths or tracks in the menu; mock tests stay.
        return NavCatalogRead(
            course_count=0, practice_lab_course_count=0, popular_courses=[], categories=[],
            career_track_count=0, career_tracks=[], learning_path_count=0, learning_paths=[],
            certifications=[], mock_test_count=nav.mock_test_count,
        )
    return nav


async def _load_category_counts(db: AsyncSession) -> list[NavCategory]:
    course_n = func.count(Course.id)
    rows = (
        await db.execute(
            select(Category, course_n)
            .outerjoin(Course, (Course.category_id == Category.id) & PUBLISHED_COURSE)
            .group_by(Category.id)
            .order_by(Category.name)
        )
    ).all()
    return [NavCategory(id=cat.id, name=cat.name, slug=cat.slug, course_count=n) for cat, n in rows]


@router.get("/public/category-course-counts", response_model=list[NavCategory])
async def get_category_course_counts(db: AsyncSession = Depends(get_db)) -> list[NavCategory]:
    """Every category with its published-course count (0 included), so the
    footer can drop topic links that would open an empty catalog (P5-04)."""
    if await courses_hidden(db):
        return []  # P6-22
    return await cached("category-course-counts", lambda: _load_category_counts(db), ttl=TTL_SECONDS)
