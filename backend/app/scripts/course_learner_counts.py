"""Read-only counts of the learner records on one or more courses, before a content replace (CB22).

For each slug: status, price, lessons/labs/quizzes linked, enrolments by status and source, orders by status
(purchases), and lesson progress, lab progress, quiz attempts, bookmarks, notes and ratings on the course's own
rows (with distinct learners). Counts only: no names, emails or ids are printed. Changes nothing.

Usage: python -m app.scripts.course_learner_counts <slug> [<slug> ...]
"""

import asyncio
import sys

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.course import Course, Section, SectionLesson, SectionQuiz
from app.models.enrollment import Enrollment
from app.models.lab import CourseLabAttachment
from app.models.lab_progress import LabProgress
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_note import LessonNote
from app.models.lesson_progress import LessonProgress
from app.models.lesson_rating import LessonRating
from app.models.order import Order
from app.models.quiz_attempt import QuizAttempt


async def counts(db, slug: str) -> None:
    course = await db.scalar(select(Course).where(Course.slug == slug))
    if course is None:
        print(f"NOT FOUND {slug}")
        return
    print(f"=== {slug}: {course.status.value}, price {course.price}")
    section_ids = list(await db.scalars(select(Section.id).where(Section.course_id == course.id)))
    lesson_ids = list(await db.scalars(select(SectionLesson.lesson_id).where(SectionLesson.section_id.in_(section_ids)))) if section_ids else []
    quiz_ids = list(await db.scalars(select(SectionQuiz.quiz_id).where(SectionQuiz.section_id.in_(section_ids)))) if section_ids else []
    lab_ids = list(await db.scalars(select(CourseLabAttachment.lab_id).where(CourseLabAttachment.course_id == course.id)))
    print(f"sections {len(section_ids)}, lessons {len(lesson_ids)}, quizzes {len(quiz_ids)}, labs {len(lab_ids)}")

    rows = (await db.execute(
        select(Enrollment.status, Enrollment.source, func.count()).where(Enrollment.course_id == course.id)
        .group_by(Enrollment.status, Enrollment.source)
    )).all()
    for status, source, n in rows:
        print(f"enrolments {status.value} {source.value}: {n}")
    linked = await db.scalar(select(func.count()).select_from(Enrollment).where(Enrollment.course_id == course.id, Enrollment.order_id.is_not(None)))
    print(f"enrolments with an order: {linked}")
    for status, n in (await db.execute(
        select(Order.status, func.count()).where(Order.course_id == course.id).group_by(Order.status)
    )).all():
        print(f"orders {status.value}: {n}")

    checks = [
        ("lesson progress", LessonProgress, LessonProgress.lesson_id, LessonProgress.user_id, lesson_ids),
        ("lesson bookmarks", LessonBookmark, LessonBookmark.lesson_id, LessonBookmark.user_id, lesson_ids),
        ("lesson notes", LessonNote, LessonNote.lesson_id, LessonNote.user_id, lesson_ids),
        ("lesson ratings", LessonRating, LessonRating.lesson_id, LessonRating.user_id, lesson_ids),
        ("quiz attempts", QuizAttempt, QuizAttempt.quiz_id, QuizAttempt.user_id, quiz_ids),
        ("lab progress", LabProgress, LabProgress.lab_id, LabProgress.user_id, lab_ids),
    ]
    for name, model, col, user_col, ids in checks:
        if not ids:
            print(f"{name}: 0")
            continue
        n = await db.scalar(select(func.count()).select_from(model).where(col.in_(ids)))
        users = await db.scalar(select(func.count(func.distinct(user_col))).where(col.in_(ids)))
        print(f"{name}: {n} rows, {users} learners")


async def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: course_learner_counts <slug> [<slug> ...]")
        sys.exit(1)
    async with AsyncSessionLocal() as db:
        for slug in sys.argv[1:]:
            await counts(db, slug)


if __name__ == "__main__":
    asyncio.run(main())
