from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.course import LessonType
from app.models.enrollment import EnrollmentStatus
from app.models.milestone import MilestoneTriggerType


class StudentEnrollmentSummary(BaseModel):
    """Slim per-enrollment progress row -- SQL aggregates only, no nested
    course tree. For pages that need "how far along am I, and where do I
    pick up" rather than the full catalog card (/api/student/enrollments)."""

    enrollment_id: UUID
    course_id: UUID
    # In My Learning through Premium (Phase 9a): opens only while Premium is live.
    via_premium: bool = False
    # Owned (e.g. with a career path) but not open yet.
    coming_soon: bool = False
    slug: str
    title: str
    thumbnail_url: str | None
    category_id: UUID | None
    category_name: str | None
    status: EnrollmentStatus
    enrolled_at: datetime
    lesson_count: int
    # P10-25/26: labs and quizzes count too; completed_count stays "lessons done".
    lab_count: int = 0
    quiz_count: int = 0
    total_duration_seconds: int
    completed_count: int
    completed_labs: int = 0
    completed_quizzes: int = 0
    percent: float
    last_activity_at: datetime | None
    next_lesson_id: UUID | None
    next_lesson_title: str | None
    next_section_title: str | None


class EnrollmentCheck(BaseModel):
    course_id: UUID
    # Owns the course: bought, free or granted (not a PREMIUM enrollment).
    enrolled: bool
    # In My Learning through Premium (Phase 9a); opens only while Premium is live.
    via_premium: bool = False


class StartCourseOut(BaseModel):
    course_id: UUID
    in_my_learning: bool


class UpNextLesson(BaseModel):
    lesson_id: UUID
    title: str
    type: LessonType
    duration_seconds: int | None
    section_title: str
    # 1-based positions in the course outline, e.g. section 4, lesson 3 -> "4.3".
    section_number: int
    lesson_number: int


class ActivityDay(BaseModel):
    date: date
    lessons_completed: int


class NextMilestone(BaseModel):
    id: UUID
    title: str
    icon_url: str | None
    points: int
    trigger_type: MilestoneTriggerType
    threshold: int
    current: int


class StudentDashboardActivity(BaseModel):
    """Learning activity derived from LessonProgress.completed_at. There's no
    time-on-task tracking in this app, so activity is counted in lessons, not
    minutes."""

    timezone: str
    today: date
    # Monday..Sunday of the current week, in `timezone`.
    week: list[ActivityDay]
    # Consecutive days (ending today, or yesterday if nothing yet today) with
    # at least one lesson completed.
    streak_days: int
    studied_today: bool
    lessons_this_week: int
    lessons_last_week: int
    courses_completed: int
    certificates_earned: int
    next_milestone: NextMilestone | None


class CourseRecommendation(BaseModel):
    course_id: UUID
    slug: str
    title: str
    thumbnail_url: str | None
    category_name: str | None
    lesson_count: int
    lab_count: int = 0
    quiz_count: int = 0
    reason: str


class TrackCourse(BaseModel):
    course_id: UUID
    slug: str
    title: str
    thumbnail_url: str | None
    stage: str | None
    percent: float
    # done | in_progress | enrolled (not started) | not_enrolled
    state: str


class StudentTrack(BaseModel):
    kind: str  # learning_path | career_track | certification
    slug: str
    title: str
    description: str | None
    thumbnail_url: str | None
    url: str
    total_courses: int
    enrolled_courses: int
    completed_courses: int
    percent: float
    courses: list[TrackCourse]
    next_course: TrackCourse | None
    reason: str | None = None  # suggestions only
    started: bool = False  # the learner pressed "Start track"


class StudentTracks(BaseModel):
    following: list[StudentTrack]  # tracks the learner started
    touched: list[StudentTrack] = []  # not started, but the learner takes some of their courses
    recommended: list[StudentTrack]
    counts: dict[str, int]  # published learning paths / career tracks / certifications


class TrackState(BaseModel):
    started: bool
    started_at: datetime | None = None
