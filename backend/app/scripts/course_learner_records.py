"""Read-only: counts of a course's learner records, before its content is replaced (CB21, 23 Dec).

Prints, per course slug: status and price; sections, lessons (how many have a video, by provider, and how many
are also linked from another course), quizzes and labs; enrolments by source and status; purchases (orders by
status and payment method, with the sum of paid amounts); and the learner records that point at its lessons,
quizzes and labs (progress, bookmarks, notes, ratings, community posts, quiz attempts, lab progress), each as rows
and distinct learners. Counts only: no names, emails or ids are printed (Actions logs are public). Changes nothing.

Usage: python -m app.scripts.course_learner_records <slug> [<slug> ...]
"""

import asyncio
import sys
from collections import Counter

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.community import CommunityPost
from app.models.course import Section, SectionLesson
from app.models.enrollment import Enrollment
from app.models.lab_progress import LabProgress
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_note import LessonNote
from app.models.lesson_progress import LessonProgress
from app.models.lesson_rating import LessonRating
from app.models.order import Order, OrderStatus
from app.models.quiz_attempt import QuizAttempt
from app.scripts.import_course_outline import _load_course


async def report(db, slug: str) -> None:
    course = await _load_course(db, slug)
    if course is None:
        print(f"{slug}: NOT FOUND")
        return
    lessons = {ln.lesson.id: ln.lesson for s in course.sections for ln in s.lesson_links}
    quiz_ids = list({ql.quiz.id for s in course.sections for ql in s.quiz_links})
    lab_ids = list({a.lab.id for a in course.lab_attachments})
    lesson_ids = list(lessons)
    print(f"== {slug}")
    print(f"status {course.status.value}, price {course.price} {course.currency}")
    print(f"{len(course.sections)} sections, {len(lessons)} lessons, {len(quiz_ids)} quizzes, {len(lab_ids)} labs")
    providers = Counter((ls.video_provider.value if ls.video_provider else "none") if ls.video_url else "no video" for ls in lessons.values())
    print("lesson videos:", dict(providers))
    if lesson_ids:
        shared = await db.scalar(
            select(func.count(func.distinct(SectionLesson.lesson_id)))
            .join(Section, Section.id == SectionLesson.section_id)
            .where(SectionLesson.lesson_id.in_(lesson_ids), Section.course_id != course.id)
        )
        print(f"lessons also linked from another course: {shared}")

    rows = (await db.execute(
        select(Enrollment.source, Enrollment.status, func.count()).where(Enrollment.course_id == course.id)
        .group_by(Enrollment.source, Enrollment.status)
    )).all()
    print("enrolments:", {f"{src.value}/{st.value}": n for src, st, n in rows} or 0)
    rows = (await db.execute(
        select(Order.status, Order.payment_method, func.count(), func.coalesce(func.sum(Order.amount), 0))
        .where(Order.course_id == course.id).group_by(Order.status, Order.payment_method)
    )).all()
    print("orders:", {f"{st.value}/{pm.value}": f"{n} (sum {amt})" for st, pm, n, amt in rows} or 0)
    paid_with_enrol = await db.scalar(
        select(func.count()).select_from(Enrollment).join(Order, Order.id == Enrollment.order_id)
        .where(Enrollment.course_id == course.id, Order.status == OrderStatus.PAID)
    )
    print(f"enrolments that came from a paid order: {paid_with_enrol}")

    checks = [
        ("lesson progress", LessonProgress, LessonProgress.lesson_id, LessonProgress.user_id, lesson_ids),
        ("lesson bookmarks", LessonBookmark, LessonBookmark.lesson_id, LessonBookmark.user_id, lesson_ids),
        ("lesson notes", LessonNote, LessonNote.lesson_id, LessonNote.user_id, lesson_ids),
        ("lesson ratings", LessonRating, LessonRating.lesson_id, LessonRating.user_id, lesson_ids),
        ("community posts", CommunityPost, CommunityPost.lesson_id, CommunityPost.author_id, lesson_ids),
        ("quiz attempts", QuizAttempt, QuizAttempt.quiz_id, QuizAttempt.user_id, quiz_ids),
        ("lab progress", LabProgress, LabProgress.lab_id, LabProgress.user_id, lab_ids),
    ]
    for name, model, col, user_col, ids in checks:
        if not ids:
            print(f"{name}: 0")
            continue
        n, users, items = (await db.execute(
            select(func.count(), func.count(func.distinct(user_col)), func.count(func.distinct(col)))
            .select_from(model).where(col.in_(ids))
        )).one()
        print(f"{name}: {n} rows, {users} learners, {items} items")


async def main() -> None:
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    async with AsyncSessionLocal() as db:
        for slug in sys.argv[1:]:
            await report(db, slug)


if __name__ == "__main__":
    asyncio.run(main())
