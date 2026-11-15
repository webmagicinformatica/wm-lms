from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, model_validator

from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.schemas.course import CourseCatalogItem


class EnrollmentCreate(BaseModel):
    course_id: UUID
    user_id: UUID | None = None
    email: EmailStr | None = None
    source: EnrollmentSource = EnrollmentSource.MANUAL

    @model_validator(mode="after")
    def _exactly_one_identifier(self) -> "EnrollmentCreate":
        if (self.user_id is None) == (self.email is None):
            raise ValueError("Provide exactly one of user_id or email")
        return self


class EnrollmentUpdate(BaseModel):
    """All fields optional -- an admin edits only what they change. At most
    one of user_id/email may be given to reassign the enrollment's student."""

    course_id: UUID | None = None
    user_id: UUID | None = None
    email: EmailStr | None = None
    source: EnrollmentSource | None = None
    status: EnrollmentStatus | None = None

    @model_validator(mode="after")
    def _not_both_identifiers(self) -> "EnrollmentUpdate":
        if self.user_id is not None and self.email is not None:
            raise ValueError("Provide at most one of user_id or email")
        return self


class EnrollmentRead(BaseModel):
    id: UUID
    user_id: UUID
    course_id: UUID
    source: EnrollmentSource
    status: EnrollmentStatus

    model_config = {"from_attributes": True}


class AdminEnrollmentRead(BaseModel):
    """Enrollment row for the admin table -- denormalizes the student's name
    and email and the course title so the UI never has to show a raw UUID."""

    id: UUID
    user_id: UUID
    user_name: str
    user_email: str
    user_phone: str | None = None
    course_id: UUID
    course_title: str
    source: EnrollmentSource
    status: EnrollmentStatus
    order_id: UUID | None
    classroom_batch_id: UUID | None
    enrolled_at: datetime


class AdminEnrollmentListResponse(BaseModel):
    items: list[AdminEnrollmentRead]
    total: int
    page: int
    page_size: int


class EnrollmentCountByCourse(BaseModel):
    course_id: UUID
    count: int


class EnrollmentProgress(BaseModel):
    completed_lessons: int
    percent: float


class StudentEnrollmentRead(BaseModel):
    """Enrollment + a public-safe summary of its course, so the student's
    "my courses" page can render without needing the instructor-only
    /api/courses/{id} endpoint (which students can't access)."""

    id: UUID
    course_id: UUID
    source: EnrollmentSource
    status: EnrollmentStatus
    course: CourseCatalogItem
    progress: EnrollmentProgress
    enrolled_at: datetime | None = None
    # Most recent lesson completion in this course (None = not started).
    # Drives "Last studied ..." and the "Recently studied" sort on My Courses.
    last_studied_at: datetime | None = None

    @classmethod
    def from_enrollment(
        cls,
        enrollment: Enrollment,
        average_rating: float | None = None,
        rating_count: int = 0,
        completed_lessons: int = 0,
        last_studied_at: datetime | None = None,
    ) -> "StudentEnrollmentRead":
        course = CourseCatalogItem.from_course(enrollment.course, average_rating, rating_count)
        percent = min(100.0, round(completed_lessons / course.lesson_count * 100, 1)) if course.lesson_count else 0.0
        return cls(
            id=enrollment.id,
            course_id=enrollment.course_id,
            source=enrollment.source,
            status=enrollment.status,
            course=course,
            progress=EnrollmentProgress(completed_lessons=completed_lessons, percent=percent),
            enrolled_at=enrollment.enrolled_at,
            last_studied_at=last_studied_at,
        )
