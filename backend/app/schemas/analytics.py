from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel


class TrendValue(BaseModel):
    """A count for the selected date range alongside the prior period of
    equal length, so the frontend can render a delta/trend arrow."""

    current: int
    previous: int
    change_percent: float | None  # None when previous == 0 (undefined % change)


class EnrollmentsByMonth(BaseModel):
    month: str  # "YYYY-MM"
    count: int


class NewStudentsByMonth(BaseModel):
    month: str  # "YYYY-MM"
    count: int


class TopCourseByEnrollment(BaseModel):
    course_id: UUID
    course_title: str
    enrollment_count: int
    completion_rate_percent: float


class BreakdownItem(BaseModel):
    id: UUID
    label: str
    enrollment_count: int
    completion_rate_percent: float


class SourceBreakdown(BaseModel):
    source: str
    count: int


class EngagementMetrics(BaseModel):
    active_learners_7d: int
    active_learners_30d: int
    avg_lessons_completed_per_active_learner_30d: float
    at_risk_students: int


class AdminAnalyticsSummary(BaseModel):
    range_start: date
    range_end: date
    total_users: int
    total_students: int
    total_instructors: int
    total_enrollments: int
    active_enrollments: int
    new_enrollments: TrendValue
    new_students: TrendValue
    overall_completion_rate_percent: float
    engagement: EngagementMetrics
    enrollments_by_month: list[EnrollmentsByMonth]
    new_students_by_month: list[NewStudentsByMonth]
    top_courses_by_enrollment: list[TopCourseByEnrollment]
    by_instructor: list[BreakdownItem]
    by_category: list[BreakdownItem]
    by_source: list[SourceBreakdown]


class LessonCompletionRow(BaseModel):
    lesson_id: UUID
    lesson_title: str
    completion_count: int
    completion_rate_percent: float


class RecentEnrollment(BaseModel):
    user_name: str
    user_email: str
    enrolled_at: datetime
    source: str


class StudentLeaderboardRow(BaseModel):
    user_name: str
    user_email: str
    lessons_completed: int
    completion_rate_percent: float
    enrolled_at: datetime


class CourseAnalytics(BaseModel):
    course_id: UUID
    course_title: str
    total_enrollments: int
    active_enrollments: int
    students_completed: int
    completion_rate_percent: float
    at_risk_students: int
    by_source: list[SourceBreakdown]
    per_lesson_completion: list[LessonCompletionRow]
    top_students: list[StudentLeaderboardRow]
    recent_enrollments: list[RecentEnrollment]
