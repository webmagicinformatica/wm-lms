import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Course


class EnrollmentSource(str, enum.Enum):
    FREE = "FREE"
    MANUAL = "MANUAL"
    PAID = "PAID"
    # A course a Premium member started (Phase 9a): listed in My Learning, but
    # it opens the course only while Premium is live (core/access.py).
    PREMIUM = "PREMIUM"


class EnrollmentStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    REVOKED = "REVOKED"


class Enrollment(Base):
    __tablename__ = "enrollments"
    __table_args__ = (UniqueConstraint("user_id", "course_id", name="uq_enrollment_user_course"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"))
    source: Mapped[EnrollmentSource] = mapped_column(
        Enum(EnrollmentSource, name="enrollment_source"), default=EnrollmentSource.MANUAL
    )
    status: Mapped[EnrollmentStatus] = mapped_column(
        Enum(EnrollmentStatus, name="enrollment_status"), default=EnrollmentStatus.ACTIVE
    )
    order_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("orders.id"), nullable=True)
    # Set when this enrollment came from a Classroom (bundle) purchase, so
    # admin reporting can trace it back to which classroom batch it was part of.
    classroom_batch_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("classroom_batches.id"), nullable=True
    )
    enrolled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    course: Mapped["Course"] = relationship()
