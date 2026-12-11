from fastapi import APIRouter, Depends
from sqlalchemy import exists, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.core.access import courses_hidden
from app.database import get_db
from app.models.blog import BlogPost, BlogPostStatus
from app.models.certification import Certification, CertificationStatus
from app.models.classroom import Classroom, ClassroomStatus
from app.models.course import Course, CourseStatus
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathStatus
from app.models.mock_test import MockExam, MockTestPack
from app.models.seo_settings import SeoSettings
from app.models.user import Role, User
from app.core.public_cache import cached, invalidate
from app.schemas.seo_settings import SeoSettingsRead, SeoSettingsUpdate, SitemapEntry, SitemapUrls
from app.services.mock_readiness import PRACTICE_SITEMAP_CACHE, practice_sets

router = APIRouter(prefix="/api", tags=["seo-settings"])

PRACTICE_SITEMAP_TTL = 600.0


async def _practice_entries(db: AsyncSession) -> list[SitemapEntry]:
    packs = await db.scalars(
        select(MockTestPack)
        .where(MockTestPack.is_published.is_(True))
        .options(
            selectinload(MockTestPack.certification),
            selectinload(MockTestPack.exams).selectinload(MockExam.questions),
        )
    )
    return [
        SitemapEntry(loc=f"/mock-tests/{pack.certification.slug}/practice/{slug}", lastmod=pack.created_at)
        for pack in packs
        for _name, slug, _w, _qs in practice_sets(pack)
    ]


async def _get_settings(db: AsyncSession) -> SeoSettings:
    settings = await db.scalar(select(SeoSettings).limit(1))
    if settings is None:
        settings = SeoSettings()
        db.add(settings)
        await db.commit()
        settings = await db.scalar(select(SeoSettings).limit(1))
    return settings


@router.get("/admin/seo-settings", response_model=SeoSettingsRead)
async def get_admin_seo_settings(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> SeoSettings:
    return await _get_settings(db)


@router.put("/admin/seo-settings", response_model=SeoSettingsRead)
async def update_seo_settings(
    payload: SeoSettingsUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SeoSettings:
    settings = await _get_settings(db)
    settings.robots_txt = payload.robots_txt
    settings.sitemap_include_courses = payload.sitemap_include_courses
    settings.sitemap_include_classrooms = payload.sitemap_include_classrooms
    settings.sitemap_include_learning_paths = payload.sitemap_include_learning_paths
    settings.sitemap_include_certifications = payload.sitemap_include_certifications
    settings.sitemap_include_blog = payload.sitemap_include_blog
    settings.head_scripts = payload.head_scripts
    await db.commit()
    invalidate("seo-settings")
    return settings


@router.get("/public/seo-settings", response_model=SeoSettingsRead)
async def get_public_seo_settings(db: AsyncSession = Depends(get_db)) -> SeoSettingsRead:
    async def load() -> SeoSettingsRead:
        return SeoSettingsRead.model_validate(await _get_settings(db))

    return await cached("seo-settings", load)


@router.get("/public/sitemap-urls", response_model=SitemapUrls)
async def get_public_sitemap_urls(db: AsyncSession = Depends(get_db)) -> SitemapUrls:
    """Aggregates slugs + last-modified timestamps for every published,
    sitemap-eligible content item, gated by the admin's per-type toggles.
    Paths are relative -- the frontend's sitemap.ts prefixes them with its
    own site URL, since that's a frontend-only concern."""
    settings = await _get_settings(db)
    entries: list[SitemapEntry] = []
    # P6-22: while courses are hidden, no course/path/track URLs are listed.
    show_courses = not await courses_hidden(db)

    if settings.sitemap_include_courses and show_courses:
        rows = await db.execute(
            select(Course.slug, Course.updated_at).where(Course.status == CourseStatus.PUBLISHED)
        )
        entries += [SitemapEntry(loc=f"/courses/{slug}", lastmod=updated_at) for slug, updated_at in rows]

    if settings.sitemap_include_classrooms:
        rows = await db.execute(
            select(Classroom.slug, Classroom.updated_at).where(
                Classroom.status == ClassroomStatus.PUBLISHED
            )
        )
        entries += [
            SitemapEntry(loc=f"/classrooms/{slug}", lastmod=updated_at) for slug, updated_at in rows
        ]

    if settings.sitemap_include_learning_paths and show_courses:
        # Learning paths and career tracks (both live at /learning-paths/<slug>)
        # with no published course are hidden on the site (P5-04), so they're
        # left out here too (P6-09).
        has_course = exists().where(
            LearningPathCourse.learning_path_id == LearningPath.id,
            LearningPathCourse.course_id == Course.id,
            Course.status == CourseStatus.PUBLISHED,
        )
        rows = await db.execute(
            select(LearningPath.slug, LearningPath.updated_at).where(
                LearningPath.status == LearningPathStatus.PUBLISHED, has_course
            )
        )
        entries += [
            SitemapEntry(loc=f"/learning-paths/{slug}", lastmod=updated_at) for slug, updated_at in rows
        ]

    if settings.sitemap_include_certifications:
        rows = await db.execute(
            select(Certification.slug, Certification.updated_at).where(
                Certification.status == CertificationStatus.PUBLISHED
            )
        )
        if show_courses:
            entries += [
                SitemapEntry(loc=f"/certifications/{slug}", lastmod=updated_at) for slug, updated_at in rows
            ]
    if settings.sitemap_include_certifications and show_courses:
        # Public mock test pages (exam overview, sample questions, FAQ); not while the store is closed (P6-26).
        rows = await db.execute(
            select(Certification.slug, MockTestPack.created_at)
            .join(MockTestPack, MockTestPack.certification_id == Certification.id)
            .where(MockTestPack.is_published.is_(True))
        )
        entries += [SitemapEntry(loc=f"/mock-tests/{slug}", lastmod=created_at) for slug, created_at in rows]
        # Practice questions by topic (P6-05): one page per pack and domain.
        # Working these out loads every question of every published pack, so
        # the list is cached and dropped when a pack or question changes.
        entries += await cached(PRACTICE_SITEMAP_CACHE, lambda: _practice_entries(db), ttl=PRACTICE_SITEMAP_TTL)

    if settings.sitemap_include_blog:
        rows = await db.execute(
            select(BlogPost.slug, BlogPost.updated_at).where(BlogPost.status == BlogPostStatus.PUBLISHED)
        )
        entries += [SitemapEntry(loc=f"/blog/{slug}", lastmod=updated_at) for slug, updated_at in rows]

    return SitemapUrls(entries=entries)
