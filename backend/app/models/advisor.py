import enum
import uuid
from datetime import datetime, time, timezone
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class AdvisorSlotStatus(str, enum.Enum):
    OPEN = "OPEN"
    BOOKED = "BOOKED"


class AdvisorSlot(Base):
    """A bookable time window an admin has opened up for a prospective
    student to talk to an admissions advisor -- public, unauthenticated
    booking (see api/routes/advisor.py). Mirrors InstructorSlot's fixed
    30-minute, single-use design, but there's no per-advisor login account:
    admins manage a single shared pool of slots, optionally labeled with
    advisor_name for their own reference."""

    __tablename__ = "advisor_slots"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[AdvisorSlotStatus] = mapped_column(
        Enum(AdvisorSlotStatus, name="advisor_slot_status"), default=AdvisorSlotStatus.OPEN
    )
    advisor_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class AdvisorEnquiryStatus(str, enum.Enum):
    PENDING = "PENDING"
    CONTACTED = "CONTACTED"
    CLOSED = "CLOSED"


class AdvisorEnquiry(Base):
    """A prospect's booking against an AdvisorSlot -- captures contact
    details directly since the visitor is usually not logged in (user_id is
    only set when a logged-in student happens to book one). slot_id is
    nullable/SET NULL so deleting a slot never cascades into losing the
    enquiry record admins need for follow-up."""

    __tablename__ = "advisor_enquiries"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    slot_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("advisor_slots.id", ondelete="SET NULL"), nullable=True
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(255))
    email: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str] = mapped_column(String(32))
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Populated by create_meet_event() when the booking is made (see
    # api/routes/advisor.py::book_advisor_slot).
    google_event_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    google_meet_link: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    status: Mapped[AdvisorEnquiryStatus] = mapped_column(
        Enum(AdvisorEnquiryStatus, name="advisor_enquiry_status"), default=AdvisorEnquiryStatus.PENDING
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    slot: Mapped["AdvisorSlot | None"] = relationship()
    user: Mapped["User | None"] = relationship()


class AdvisorAvailabilityRule(Base):
    """A weekly recurring pattern (e.g. "Monday 14:00-16:00 UTC") an admin
    has defined for the shared advisor-slot pool. Periodically materialized
    into real AdvisorSlot rows by
    app.services.availability.generate_advisor_slots -- mirrors
    InstructorAvailabilityRule. day_of_week/start_time/end_time are all UTC
    (0=Monday..6=Sunday, matching date.weekday())."""

    __tablename__ = "advisor_availability_rules"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    day_of_week: Mapped[int] = mapped_column(Integer)
    start_time: Mapped[time] = mapped_column(Time)
    end_time: Mapped[time] = mapped_column(Time)
    slot_duration_minutes: Mapped[int] = mapped_column(Integer, default=15)
    advisor_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
