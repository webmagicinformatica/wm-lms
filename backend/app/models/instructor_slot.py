import enum
import uuid
from datetime import datetime, time, timezone
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class InstructorSlotStatus(str, enum.Enum):
    OPEN = "OPEN"
    BOOKED = "BOOKED"


class InstructorSlot(Base):
    """A bookable time window an instructor has opened up for 1:1
    doubt-solving with students (gated at booking time by the
    "instructor_connect" plan feature, require_plan_feature in core/access.py). Each slot is
    single-use: OPEN -> BOOKED by one student, or back to OPEN if that
    student cancels."""

    __tablename__ = "instructor_slots"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[InstructorSlotStatus] = mapped_column(
        Enum(InstructorSlotStatus, name="instructor_slot_status"), default=InstructorSlotStatus.OPEN
    )
    student_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    topic: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Populated by create_meet_event() when the booking is made (see
    # api/routes/instructor_slots.py::book_slot) -- the Google Calendar
    # event id, so cancel_my_booking can delete it, and the Meet link.
    google_event_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    meeting_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    booked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    instructor: Mapped["User"] = relationship(foreign_keys=[instructor_id])
    student: Mapped["User | None"] = relationship(foreign_keys=[student_id])


class InstructorAvailabilityRule(Base):
    """A weekly recurring pattern (e.g. "Monday 14:00-16:00 UTC") an
    instructor (or admin, on their behalf) has defined. Periodically
    materialized into real InstructorSlot rows by
    app.services.availability.generate_instructor_slots -- this table only
    holds the *rule*, never a bookable slot itself. day_of_week/start_time/
    end_time are all UTC (0=Monday..6=Sunday, matching date.weekday())."""

    __tablename__ = "instructor_availability_rules"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    day_of_week: Mapped[int] = mapped_column(Integer)
    start_time: Mapped[time] = mapped_column(Time)
    end_time: Mapped[time] = mapped_column(Time)
    slot_duration_minutes: Mapped[int] = mapped_column(Integer, default=15)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    instructor: Mapped["User"] = relationship(foreign_keys=[instructor_id])
