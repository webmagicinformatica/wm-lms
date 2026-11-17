"""Lesson ratings + written reviews, for Admin > Ratings and the daily report.

A lesson can be linked into more than one course; a rating is shown under
the first course the lesson belongs to (by title), which is the course the
student almost always rated it in.
"""

from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course, Lesson, Section, SectionLesson
from app.models.lesson_rating import LessonRating
from app.models.user import User


@dataclass
class ReviewRow:
    id: UUID
    rating: int
    feedback: str | None
    created_at: datetime
    updated_at: datetime
    lesson_id: UUID
    lesson_title: str
    course_id: UUID | None
    course_title: str | None
    course_slug: str | None
    user_id: UUID
    user_name: str
    user_email: str


def _first_course(column):
    return (
        select(column)
        .select_from(SectionLesson)
        .join(Section, Section.id == SectionLesson.section_id)
        .join(Course, Course.id == Section.course_id)
        .where(SectionLesson.lesson_id == LessonRating.lesson_id)
        .order_by(Course.title)
        .limit(1)
        .scalar_subquery()
    )


def reviews_query(*, course_id: UUID | None = None, stars: int | None = None) -> Select:
    query = (
        select(
            LessonRating.id,
            LessonRating.rating,
            LessonRating.feedback,
            LessonRating.created_at,
            LessonRating.updated_at,
            Lesson.id,
            Lesson.title,
            _first_course(Course.id),
            _first_course(Course.title),
            _first_course(Course.slug),
            User.id,
            User.name,
            User.email,
        )
        .join(Lesson, Lesson.id == LessonRating.lesson_id)
        .join(User, User.id == LessonRating.user_id)
        .order_by(LessonRating.updated_at.desc())
    )
    if course_id is not None:
        query = query.where(
            LessonRating.lesson_id.in_(
                select(SectionLesson.lesson_id)
                .join(Section, Section.id == SectionLesson.section_id)
                .where(Section.course_id == course_id)
            )
        )
    if stars is not None:
        query = query.where(LessonRating.rating == stars)
    return query


def to_rows(result) -> list[ReviewRow]:
    return [ReviewRow(*row) for row in result]


async def reviews_between(db: AsyncSession, start: datetime, end: datetime) -> list[ReviewRow]:
    """Ratings written or edited in [start, end), newest first."""
    query = reviews_query().where(LessonRating.updated_at >= start, LessonRating.updated_at < end)
    return to_rows((await db.execute(query)).all())


async def course_summaries(db: AsyncSession) -> list[tuple[UUID, str, float, int]]:
    """(course id, title, average stars, rating count) for every rated course."""
    rows = (
        await db.execute(
            select(Course.id, Course.title, func.avg(LessonRating.rating), func.count(LessonRating.id))
            .select_from(LessonRating)
            .join(SectionLesson, SectionLesson.lesson_id == LessonRating.lesson_id)
            .join(Section, Section.id == SectionLesson.section_id)
            .join(Course, Course.id == Section.course_id)
            .group_by(Course.id, Course.title)
            .order_by(func.count(LessonRating.id).desc(), Course.title)
        )
    ).all()
    return [(cid, title, round(float(avg), 2), count) for cid, title, avg, count in rows]
