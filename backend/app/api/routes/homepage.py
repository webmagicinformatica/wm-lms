from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.routes.catalog import _course_rating_map
from app.core.deps import require_role
from app.database import get_db
from app.models.course import Course, CourseStatus, Section, SectionLesson, SectionQuiz
from app.models.homepage import FeaturedCourse
from app.models.lab import CourseLabAttachment
from app.models.user import Role, User
from app.schemas.course import CourseCatalogItem, ReorderItem
from app.schemas.homepage import FeaturedCourseAdd, FeaturedCourseRead

router = APIRouter(prefix="/api", tags=["homepage"])

ADMIN_LIST_OPTIONS = (
    selectinload(FeaturedCourse.course).selectinload(Course.category),
    selectinload(FeaturedCourse.course).selectinload(Course.tags),
    selectinload(FeaturedCourse.course).selectinload(Course.tools),
)

# --- Admin curation ---


@router.get("/admin/featured-courses", response_model=list[FeaturedCourseRead])
async def list_featured_courses_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[FeaturedCourse]:
    query = select(FeaturedCourse).order_by(FeaturedCourse.order).options(*ADMIN_LIST_OPTIONS)
    return list(await db.scalars(query))


@router.post("/admin/featured-courses", response_model=FeaturedCourseRead, status_code=status.HTTP_201_CREATED)
async def add_featured_course(
    payload: FeaturedCourseAdd,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> FeaturedCourse:
    course = await db.get(Course, payload.course_id)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    item = FeaturedCourse(course_id=course.id, order=payload.order)
    db.add(item)
    await db.commit()
    await db.refresh(item, attribute_names=["course"])
    await db.refresh(item.course, attribute_names=["category", "tags", "tools"])
    return item


@router.delete("/admin/featured-courses/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_featured_course(
    item_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    item = await db.get(FeaturedCourse, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    await db.delete(item)
    await db.commit()


@router.patch("/admin/featured-courses/reorder", status_code=status.HTTP_204_NO_CONTENT)
async def reorder_featured_courses(
    items: list[ReorderItem],
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    for item in items:
        row = await db.get(FeaturedCourse, item.id)
        if row is not None:
            row.order = item.order
    await db.commit()


# --- Public catalog ---


@router.get("/catalog/featured-courses", response_model=list[CourseCatalogItem])
async def list_featured_courses_catalog(db: AsyncSession = Depends(get_db)) -> list[CourseCatalogItem]:
    query = (
        select(FeaturedCourse)
        .join(Course, Course.id == FeaturedCourse.course_id)
        .where(Course.status == CourseStatus.PUBLISHED)
        .order_by(FeaturedCourse.order)
        .options(
            selectinload(FeaturedCourse.course).selectinload(Course.instructor),
            selectinload(FeaturedCourse.course).selectinload(Course.category),
            selectinload(FeaturedCourse.course).selectinload(Course.tags),
            selectinload(FeaturedCourse.course).selectinload(Course.tools),
            selectinload(FeaturedCourse.course)
            .selectinload(Course.sections)
            .selectinload(Section.lesson_links)
            .selectinload(SectionLesson.lesson),
            selectinload(FeaturedCourse.course)
            .selectinload(Course.sections)
            .selectinload(Section.quiz_links)
            .selectinload(SectionQuiz.quiz),
            selectinload(FeaturedCourse.course)
            .selectinload(Course.lab_attachments)
            .selectinload(CourseLabAttachment.lab),
        )
    )
    items = list(await db.scalars(query))
    courses = [item.course for item in items]
    rating_map = await _course_rating_map(db, [c.id for c in courses])
    return [CourseCatalogItem.from_course(c, *rating_map.get(c.id, (None, 0))) for c in courses]
