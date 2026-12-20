"""One progress rule for courses (P10-25, owner 20 Dec 2026).

A course's items are its distinct lessons, its attached labs (in a section or under "Additional labs") and its
section quizzes. An item is done when:

- a lesson has a LessonProgress row,
- a lab has a LabProgress row (P10-22, "Complete and continue" on the lab page),
- a quiz has a passed, non-practice QuizAttempt (practice runs can reveal answers, so they don't count).

Course percent and "complete" (certificates, milestones) are done items over all items. Every place that shows a
learner's progress in a course uses this module, so "100%" means the same thing everywhere.
"""

from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course, Section, SectionLesson, SectionQuiz
from app.models.lab import CourseLabAttachment
from app.models.lab_progress import LabProgress
from app.models.lesson_progress import LessonProgress
from app.models.quiz_attempt import QuizAttempt


@dataclass
class ItemCounts:
    lessons: int = 0
    labs: int = 0
    quizzes: int = 0

    @property
    def total(self) -> int:
        return self.lessons + self.labs + self.quizzes


@dataclass
class CompletedIds:
    """Which items of one course a learner has done (for ticks in the curriculum)."""

    lessons: set[UUID] = field(default_factory=set)
    labs: set[UUID] = field(default_factory=set)
    quizzes: set[UUID] = field(default_factory=set)


def percent(done: int, total: int) -> float:
    return min(100.0, round(done / total * 100, 1)) if total else 0.0


def is_complete(done: ItemCounts, total: ItemCounts) -> bool:
    return total.total > 0 and done.total >= total.total


def loaded_course_totals(course: Course) -> ItemCounts:
    """Totals from a course whose sections (lesson and quiz links) and lab_attachments are loaded."""
    return ItemCounts(
        lessons=len({link.lesson_id for section in course.sections for link in section.lesson_links}),
        labs=len({attachment.lab_id for attachment in course.lab_attachments}),
        quizzes=len({link.quiz_id for section in course.sections for link in section.quiz_links}),
    )


async def course_totals(db: AsyncSession, course_ids: Iterable[UUID]) -> dict[UUID, ItemCounts]:
    """Distinct lessons, labs and quizzes per course, without loading the courses."""
    ids = list(set(course_ids))
    totals: dict[UUID, ItemCounts] = defaultdict(ItemCounts)
    if not ids:
        return {}
    for course_id, n in await db.execute(
        select(Section.course_id, func.count(func.distinct(SectionLesson.lesson_id)))
        .join(Section, Section.id == SectionLesson.section_id)
        .where(Section.course_id.in_(ids))
        .group_by(Section.course_id)
    ):
        totals[course_id].lessons = n
    for course_id, n in await db.execute(
        select(CourseLabAttachment.course_id, func.count(func.distinct(CourseLabAttachment.lab_id)))
        .where(CourseLabAttachment.course_id.in_(ids))
        .group_by(CourseLabAttachment.course_id)
    ):
        totals[course_id].labs = n
    for course_id, n in await db.execute(
        select(Section.course_id, func.count(func.distinct(SectionQuiz.quiz_id)))
        .join(Section, Section.id == SectionQuiz.section_id)
        .where(Section.course_id.in_(ids))
        .group_by(Section.course_id)
    ):
        totals[course_id].quizzes = n
    return {course_id: totals.get(course_id, ItemCounts()) for course_id in ids}


async def completed_counts(db: AsyncSession, user_id: UUID, course_ids: Iterable[UUID]) -> dict[UUID, ItemCounts]:
    """Distinct lessons, labs and quizzes the user has done, per course (courses with nothing done are absent)."""
    ids = list(set(course_ids))
    if not ids:
        return {}
    done: dict[UUID, ItemCounts] = defaultdict(ItemCounts)
    for course_id, n in await db.execute(
        select(Section.course_id, func.count(func.distinct(LessonProgress.lesson_id)))
        .select_from(LessonProgress)
        .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(LessonProgress.user_id == user_id, Section.course_id.in_(ids))
        .group_by(Section.course_id)
    ):
        done[course_id].lessons = n
    for course_id, n in await db.execute(
        select(CourseLabAttachment.course_id, func.count(func.distinct(LabProgress.lab_id)))
        .select_from(LabProgress)
        .join(CourseLabAttachment, CourseLabAttachment.lab_id == LabProgress.lab_id)
        .where(LabProgress.user_id == user_id, CourseLabAttachment.course_id.in_(ids))
        .group_by(CourseLabAttachment.course_id)
    ):
        done[course_id].labs = n
    for course_id, n in await db.execute(
        select(Section.course_id, func.count(func.distinct(QuizAttempt.quiz_id)))
        .select_from(QuizAttempt)
        .join(SectionQuiz, SectionQuiz.quiz_id == QuizAttempt.quiz_id)
        .join(Section, Section.id == SectionQuiz.section_id)
        .where(
            QuizAttempt.user_id == user_id,
            QuizAttempt.passed.is_(True),
            QuizAttempt.is_practice.is_(False),
            Section.course_id.in_(ids),
        )
        .group_by(Section.course_id)
    ):
        done[course_id].quizzes = n
    return dict(done)


async def last_studied(db: AsyncSession, user_id: UUID, course_ids: Iterable[UUID]) -> dict[UUID, datetime]:
    """Latest lesson or lab completion per course (drives "Last studied" and "Recently studied")."""
    ids = list(set(course_ids))
    if not ids:
        return {}
    latest: dict[UUID, datetime] = {}
    queries = (
        select(Section.course_id, func.max(LessonProgress.completed_at))
        .select_from(LessonProgress)
        .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(LessonProgress.user_id == user_id, Section.course_id.in_(ids))
        .group_by(Section.course_id),
        select(CourseLabAttachment.course_id, func.max(LabProgress.completed_at))
        .select_from(LabProgress)
        .join(CourseLabAttachment, CourseLabAttachment.lab_id == LabProgress.lab_id)
        .where(LabProgress.user_id == user_id, CourseLabAttachment.course_id.in_(ids))
        .group_by(CourseLabAttachment.course_id),
    )
    for query in queries:
        for course_id, at in await db.execute(query):
            if at is not None and (course_id not in latest or at > latest[course_id]):
                latest[course_id] = at
    return latest


async def completed_ids(db: AsyncSession, user_id: UUID, course: Course) -> CompletedIds:
    """The items of one loaded course (sections with lesson/quiz links, lab_attachments) the user has done."""
    lesson_ids = {link.lesson_id for section in course.sections for link in section.lesson_links}
    lab_ids = {attachment.lab_id for attachment in course.lab_attachments}
    quiz_ids = {link.quiz_id for section in course.sections for link in section.quiz_links}
    result = CompletedIds()
    if lesson_ids:
        result.lessons = set(
            await db.scalars(
                select(LessonProgress.lesson_id).where(
                    LessonProgress.user_id == user_id, LessonProgress.lesson_id.in_(lesson_ids)
                )
            )
        )
    if lab_ids:
        result.labs = set(
            await db.scalars(
                select(LabProgress.lab_id).where(LabProgress.user_id == user_id, LabProgress.lab_id.in_(lab_ids))
            )
        )
    if quiz_ids:
        result.quizzes = set(
            await db.scalars(
                select(QuizAttempt.quiz_id)
                .where(
                    QuizAttempt.user_id == user_id,
                    QuizAttempt.quiz_id.in_(quiz_ids),
                    QuizAttempt.passed.is_(True),
                    QuizAttempt.is_practice.is_(False),
                )
                .distinct()
            )
        )
    return result


async def course_progress(db: AsyncSession, user_id: UUID, course_id: UUID) -> tuple[ItemCounts, ItemCounts]:
    """(done, total) for one course."""
    total = (await course_totals(db, [course_id])).get(course_id, ItemCounts())
    done = (await completed_counts(db, user_id, [course_id])).get(course_id, ItemCounts())
    return done, total


async def touched_course_ids(db: AsyncSession, user_id: UUID) -> set[UUID]:
    """Courses in which the user has done at least one item (for certificate backfill)."""
    lesson_courses = select(Section.course_id).select_from(LessonProgress).join(
        SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id
    ).join(Section, Section.id == SectionLesson.section_id).where(LessonProgress.user_id == user_id)
    lab_courses = select(CourseLabAttachment.course_id).select_from(LabProgress).join(
        CourseLabAttachment, CourseLabAttachment.lab_id == LabProgress.lab_id
    ).where(LabProgress.user_id == user_id)
    quiz_courses = select(Section.course_id).select_from(QuizAttempt).join(
        SectionQuiz, SectionQuiz.quiz_id == QuizAttempt.quiz_id
    ).join(Section, Section.id == SectionQuiz.section_id).where(
        QuizAttempt.user_id == user_id, QuizAttempt.passed.is_(True), QuizAttempt.is_practice.is_(False)
    )
    ids: set[UUID] = set()
    for query in (lesson_courses, lab_courses, quiz_courses):
        ids.update(await db.scalars(query.distinct()))
    return ids


async def completed_counts_by_user(
    db: AsyncSession, course_id: UUID, user_ids: Iterable[UUID]
) -> dict[UUID, ItemCounts]:
    """Distinct lessons, labs and quizzes each user has done in one course (instructor analytics)."""
    ids = list(set(user_ids))
    if not ids:
        return {}
    done: dict[UUID, ItemCounts] = defaultdict(ItemCounts)
    for user_id, n in await db.execute(
        select(LessonProgress.user_id, func.count(func.distinct(LessonProgress.lesson_id)))
        .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(Section.course_id == course_id, LessonProgress.user_id.in_(ids))
        .group_by(LessonProgress.user_id)
    ):
        done[user_id].lessons = n
    for user_id, n in await db.execute(
        select(LabProgress.user_id, func.count(func.distinct(LabProgress.lab_id)))
        .join(CourseLabAttachment, CourseLabAttachment.lab_id == LabProgress.lab_id)
        .where(CourseLabAttachment.course_id == course_id, LabProgress.user_id.in_(ids))
        .group_by(LabProgress.user_id)
    ):
        done[user_id].labs = n
    for user_id, n in await db.execute(
        select(QuizAttempt.user_id, func.count(func.distinct(QuizAttempt.quiz_id)))
        .join(SectionQuiz, SectionQuiz.quiz_id == QuizAttempt.quiz_id)
        .join(Section, Section.id == SectionQuiz.section_id)
        .where(
            Section.course_id == course_id,
            QuizAttempt.user_id.in_(ids),
            QuizAttempt.passed.is_(True),
            QuizAttempt.is_practice.is_(False),
        )
        .group_by(QuizAttempt.user_id)
    ):
        done[user_id].quizzes = n
    return dict(done)
