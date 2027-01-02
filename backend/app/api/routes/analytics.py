from datetime import date, datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, func, select, union_all
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.course import Course, CourseStatus, Section, SectionLesson, SectionQuiz
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.lab import CourseLabAttachment
from app.models.lab_progress import LabProgress
from app.models.lesson_progress import LessonProgress
from app.models.quiz_attempt import QuizAttempt
from app.models.taxonomy import Category
from app.models.user import Role, User
from app.schemas.analytics import (
    AdminAnalyticsSummary,
    BreakdownItem,
    EngagementMetrics,
    EnrollmentsByMonth,
    NewStudentsByMonth,
    SourceBreakdown,
    TopCourseByEnrollment,
    TrendValue,
)

router = APIRouter(prefix="/api/admin", tags=["admin-analytics"])

RangeKey = Literal["7d", "30d", "90d", "custom"]
_RANGE_DAYS = {"7d": 7, "30d": 30, "90d": 90}


def _resolve_range(
    range_key: RangeKey, start_date: date | None, end_date: date | None
) -> tuple[date, date, date, date]:
    """Returns (start, end, prev_start, prev_end) -- the selected window and
    the immediately-preceding window of equal length, for trend deltas."""
    today = datetime.now(timezone.utc).date()
    if range_key == "custom" and start_date is not None and end_date is not None:
        start, end = start_date, end_date
    else:
        days = _RANGE_DAYS.get(range_key, 30)
        end = today
        start = end - timedelta(days=days - 1)

    period_len = (end - start).days + 1
    prev_end = start - timedelta(days=1)
    prev_start = prev_end - timedelta(days=period_len - 1)
    return start, end, prev_start, prev_end


def _trend(current: int, previous: int) -> TrendValue:
    change_percent = round((current - previous) / previous * 100, 1) if previous else None
    return TrendValue(current=current, previous=previous, change_percent=change_percent)


@router.get("/analytics", response_model=AdminAnalyticsSummary)
async def admin_analytics_summary(
    range: RangeKey = Query(default="30d"),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminAnalyticsSummary:
    range_start, range_end, prev_start, prev_end = _resolve_range(range, start_date, end_date)
    range_end_exclusive = datetime.combine(range_end + timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc)
    range_start_dt = datetime.combine(range_start, datetime.min.time(), tzinfo=timezone.utc)
    prev_start_dt = datetime.combine(prev_start, datetime.min.time(), tzinfo=timezone.utc)
    prev_end_exclusive = datetime.combine(prev_end + timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc)

    total_users, total_students, total_instructors = (
        await db.execute(
            select(
                func.count(User.id),
                func.count(User.id).filter(User.role == Role.STUDENT),
                func.count(User.id).filter(User.role == Role.INSTRUCTOR),
            )
        )
    ).one()

    total_enrollments = await db.scalar(select(func.count(Enrollment.id))) or 0

    # Completion is computed entirely in SQL: per active enrollment, compare
    # the items (lessons, labs, quizzes) the student has done in that course against the
    # course's lesson count, then aggregate per course. This used to load
    # every active enrollment row (and every per-user progress count) into
    # Python, which grows linearly with the student base.
    now = datetime.now(timezone.utc)
    at_risk_cutoff = now - timedelta(days=14)
    # P10-25: a course's items are its lessons, labs and section quizzes; done means lesson completed, lab
    # marked done, quiz passed in a real attempt (services/course_progress.py). Each part counts distinct ids.
    item_parts = union_all(
        select(Section.course_id.label("course_id"), func.count(func.distinct(SectionLesson.lesson_id)).label("n"))
        .join(SectionLesson, SectionLesson.section_id == Section.id)
        .group_by(Section.course_id),
        select(CourseLabAttachment.course_id, func.count(func.distinct(CourseLabAttachment.lab_id)))
        .group_by(CourseLabAttachment.course_id),
        select(Section.course_id, func.count(func.distinct(SectionQuiz.quiz_id)))
        .join(SectionQuiz, SectionQuiz.section_id == Section.id)
        .group_by(Section.course_id),
    ).subquery()
    lessons_per_course = (
        select(item_parts.c.course_id.label("course_id"), func.sum(item_parts.c.n).label("total"))
        .group_by(item_parts.c.course_id)
        .subquery()
    )
    done_parts = union_all(
        select(
            LessonProgress.user_id.label("user_id"),
            Section.course_id.label("course_id"),
            func.count(func.distinct(LessonProgress.lesson_id)).label("n"),
        )
        .select_from(LessonProgress)
        .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .group_by(LessonProgress.user_id, Section.course_id),
        select(LabProgress.user_id, CourseLabAttachment.course_id, func.count(func.distinct(LabProgress.lab_id)))
        .select_from(LabProgress)
        .join(CourseLabAttachment, CourseLabAttachment.lab_id == LabProgress.lab_id)
        .group_by(LabProgress.user_id, CourseLabAttachment.course_id),
        select(QuizAttempt.user_id, Section.course_id, func.count(func.distinct(QuizAttempt.quiz_id)))
        .select_from(QuizAttempt)
        .join(SectionQuiz, SectionQuiz.quiz_id == QuizAttempt.quiz_id)
        .join(Section, Section.id == SectionQuiz.section_id)
        .where(QuizAttempt.passed.is_(True), QuizAttempt.is_practice.is_(False))
        .group_by(QuizAttempt.user_id, Section.course_id),
    ).subquery()
    progress_per_user_course = (
        select(
            done_parts.c.user_id.label("user_id"),
            done_parts.c.course_id.label("course_id"),
            func.sum(done_parts.c.n).label("done"),
        )
        .group_by(done_parts.c.user_id, done_parts.c.course_id)
        .subquery()
    )
    done = func.coalesce(progress_per_user_course.c.done, 0)
    is_completed = and_(lessons_per_course.c.total > 0, done >= lessons_per_course.c.total)
    per_course_rows = (
        await db.execute(
            select(
                Enrollment.course_id,
                func.count(Enrollment.id),
                func.count(Enrollment.id).filter(is_completed),
                # "At risk": enrolled 14+ days ago and nothing done yet.
                func.count(Enrollment.id).filter(
                    Enrollment.enrolled_at <= at_risk_cutoff, done == 0, Course.status != CourseStatus.COMING_SOON
                ),
            )
            .join(Course, Course.id == Enrollment.course_id)
            .outerjoin(lessons_per_course, lessons_per_course.c.course_id == Enrollment.course_id)
            .outerjoin(
                progress_per_user_course,
                and_(
                    progress_per_user_course.c.user_id == Enrollment.user_id,
                    progress_per_user_course.c.course_id == Enrollment.course_id,
                ),
            )
            .where(Enrollment.status == EnrollmentStatus.ACTIVE)
            .group_by(Enrollment.course_id)
        )
    ).all()

    enrollment_count_by_course: dict[UUID, int] = {}
    completed_count_by_course: dict[UUID, int] = {}
    at_risk_students = 0
    for course_id, enrolled, completed, at_risk in per_course_rows:
        enrollment_count_by_course[course_id] = enrolled
        if completed:
            completed_count_by_course[course_id] = completed
        at_risk_students += at_risk
    course_ids = set(enrollment_count_by_course)
    active_enrollments = sum(enrollment_count_by_course.values())
    completed_enrollments = sum(completed_count_by_course.values())

    overall_completion_rate_percent = (
        round(completed_enrollments / active_enrollments * 100, 1) if active_enrollments else 0.0
    )

    # --- Trend deltas: new enrollments / new students, current vs. prior period ---
    new_enrollments_current = await db.scalar(
        select(func.count(Enrollment.id)).where(
            Enrollment.enrolled_at >= range_start_dt, Enrollment.enrolled_at < range_end_exclusive
        )
    ) or 0
    new_enrollments_previous = await db.scalar(
        select(func.count(Enrollment.id)).where(
            Enrollment.enrolled_at >= prev_start_dt, Enrollment.enrolled_at < prev_end_exclusive
        )
    ) or 0
    new_students_current = await db.scalar(
        select(func.count(User.id)).where(
            User.role == Role.STUDENT,
            User.created_at >= range_start_dt,
            User.created_at < range_end_exclusive,
        )
    ) or 0
    new_students_previous = await db.scalar(
        select(func.count(User.id)).where(
            User.role == Role.STUDENT,
            User.created_at >= prev_start_dt,
            User.created_at < prev_end_exclusive,
        )
    ) or 0

    # --- Engagement: activity is measured off LessonProgress.completed_at,
    # independent of the range picker (always trailing 7d/30d from now) ---
    active_learners_7d = await db.scalar(
        select(func.count(func.distinct(LessonProgress.user_id))).where(
            LessonProgress.completed_at >= now - timedelta(days=7)
        )
    ) or 0
    active_learners_30d = await db.scalar(
        select(func.count(func.distinct(LessonProgress.user_id))).where(
            LessonProgress.completed_at >= now - timedelta(days=30)
        )
    ) or 0
    lessons_completed_30d = await db.scalar(
        select(func.count(LessonProgress.id)).where(
            LessonProgress.completed_at >= now - timedelta(days=30)
        )
    ) or 0
    avg_lessons_per_active_learner = (
        round(lessons_completed_30d / active_learners_30d, 1) if active_learners_30d else 0.0
    )

    engagement = EngagementMetrics(
        active_learners_7d=active_learners_7d,
        active_learners_30d=active_learners_30d,
        avg_lessons_completed_per_active_learner_30d=avg_lessons_per_active_learner,
        at_risk_students=at_risk_students,
    )

    # --- Time series (all-time, independent of the range picker) ---
    month_expr = func.to_char(Enrollment.enrolled_at, "YYYY-MM").label("month")
    enrollments_by_month_rows = (
        await db.execute(
            select(month_expr, func.count(Enrollment.id)).group_by(month_expr).order_by(month_expr)
        )
    ).all()

    student_month_expr = func.to_char(User.created_at, "YYYY-MM").label("month")
    new_students_by_month_rows = (
        await db.execute(
            select(student_month_expr, func.count(User.id))
            .where(User.role == Role.STUDENT)
            .group_by(student_month_expr)
            .order_by(student_month_expr)
        )
    ).all()

    # --- Top courses by enrollment ---
    top_course_titles: dict[UUID, str] = {}
    if enrollment_count_by_course:
        title_rows = await db.execute(
            select(Course.id, Course.title).where(Course.id.in_(enrollment_count_by_course.keys()))
        )
        top_course_titles = dict(title_rows.all())
    top_courses = sorted(enrollment_count_by_course.items(), key=lambda item: item[1], reverse=True)[:10]

    # --- Breakdown by instructor ---
    course_instructor_and_category: dict[UUID, tuple[UUID, UUID | None]] = {}
    if course_ids:
        rows = await db.execute(
            select(Course.id, Course.instructor_id, Course.category_id).where(Course.id.in_(course_ids))
        )
        course_instructor_and_category = {row[0]: (row[1], row[2]) for row in rows.all()}

    enrollment_count_by_instructor: dict[UUID, int] = {}
    completed_count_by_instructor: dict[UUID, int] = {}
    enrollment_count_by_category: dict[UUID, int] = {}
    completed_count_by_category: dict[UUID, int] = {}
    for course_id, count in enrollment_count_by_course.items():
        instructor_id, category_id = course_instructor_and_category.get(course_id, (None, None))
        completed = completed_count_by_course.get(course_id, 0)
        if instructor_id is not None:
            enrollment_count_by_instructor[instructor_id] = (
                enrollment_count_by_instructor.get(instructor_id, 0) + count
            )
            completed_count_by_instructor[instructor_id] = (
                completed_count_by_instructor.get(instructor_id, 0) + completed
            )
        if category_id is not None:
            enrollment_count_by_category[category_id] = (
                enrollment_count_by_category.get(category_id, 0) + count
            )
            completed_count_by_category[category_id] = (
                completed_count_by_category.get(category_id, 0) + completed
            )

    instructor_names: dict[UUID, str] = {}
    if enrollment_count_by_instructor:
        rows = await db.execute(
            select(User.id, User.name).where(User.id.in_(enrollment_count_by_instructor.keys()))
        )
        instructor_names = dict(rows.all())

    category_names: dict[UUID, str] = {}
    if enrollment_count_by_category:
        rows = await db.execute(
            select(Category.id, Category.name).where(Category.id.in_(enrollment_count_by_category.keys()))
        )
        category_names = dict(rows.all())

    by_instructor = sorted(
        (
            BreakdownItem(
                id=instructor_id,
                label=instructor_names.get(instructor_id, ""),
                enrollment_count=count,
                completion_rate_percent=(
                    round(completed_count_by_instructor.get(instructor_id, 0) / count * 100, 1)
                    if count
                    else 0.0
                ),
            )
            for instructor_id, count in enrollment_count_by_instructor.items()
        ),
        key=lambda item: item.enrollment_count,
        reverse=True,
    )

    by_category = sorted(
        (
            BreakdownItem(
                id=category_id,
                label=category_names.get(category_id, "Uncategorized"),
                enrollment_count=count,
                completion_rate_percent=(
                    round(completed_count_by_category.get(category_id, 0) / count * 100, 1)
                    if count
                    else 0.0
                ),
            )
            for category_id, count in enrollment_count_by_category.items()
        ),
        key=lambda item: item.enrollment_count,
        reverse=True,
    )

    # --- Breakdown by enrollment source ---
    source_rows = (
        await db.execute(
            select(Enrollment.source, func.count(Enrollment.id))
            .where(Enrollment.status == EnrollmentStatus.ACTIVE)
            .group_by(Enrollment.source)
        )
    ).all()
    by_source = [SourceBreakdown(source=row[0].value, count=row[1]) for row in source_rows]

    return AdminAnalyticsSummary(
        range_start=range_start,
        range_end=range_end,
        total_users=total_users,
        total_students=total_students,
        total_instructors=total_instructors,
        total_enrollments=total_enrollments,
        active_enrollments=active_enrollments,
        new_enrollments=_trend(new_enrollments_current, new_enrollments_previous),
        new_students=_trend(new_students_current, new_students_previous),
        overall_completion_rate_percent=overall_completion_rate_percent,
        engagement=engagement,
        enrollments_by_month=[
            EnrollmentsByMonth(month=row[0], count=row[1]) for row in enrollments_by_month_rows
        ],
        new_students_by_month=[
            NewStudentsByMonth(month=row[0], count=row[1]) for row in new_students_by_month_rows
        ],
        top_courses_by_enrollment=[
            TopCourseByEnrollment(
                course_id=course_id,
                course_title=top_course_titles.get(course_id, ""),
                enrollment_count=count,
                completion_rate_percent=(
                    round(completed_count_by_course.get(course_id, 0) / count * 100, 1) if count else 0.0
                ),
            )
            for course_id, count in top_courses
        ],
        by_instructor=by_instructor,
        by_category=by_category,
        by_source=by_source,
    )
