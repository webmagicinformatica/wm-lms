import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Index, Integer, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.user import User


class CourseReviewStatus(str, enum.Enum):
    PENDING = "PENDING"  # waiting for an admin (Admin > Ratings & Reviews)
    APPROVED = "APPROVED"  # shown on the course page and counted in its average
    HIDDEN = "HIDDEN"  # kept for the record, never shown


class CourseReview(Base):
    """A learner's 1-5 star rating and short written review of a whole
    course, asked for once they have completed every lesson (P5-09).

    One review per (user, course): editing it updates the row and sends it
    back to PENDING, so nothing reaches the public course page without an
    admin approving it. Separate from LessonRating (per-lesson feedback that
    feeds the catalog card stars)."""

    __tablename__ = "course_reviews"
    __table_args__ = (
        UniqueConstraint("user_id", "course_id", name="uq_course_review_user_course"),
        Index("ix_course_reviews_course_status", "course_id", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"))
    rating: Mapped[int] = mapped_column(Integer)
    review: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[CourseReviewStatus] = mapped_column(
        Enum(CourseReviewStatus, name="course_review_status"), default=CourseReviewStatus.PENDING, index=True
    )
    moderated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    user: Mapped["User"] = relationship()
    course: Mapped["Course"] = relationship()
