import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class InstructorSlotStatus(str, enum.Enum):
    OPEN = "OPEN"
    BOOKED = "BOOKED"


class InstructorSlot(Base):
    """A bookable time window an instructor has opened up for 1:1
    doubt-solving with students (Premium subscribers only -- see
    require_premium_access, checked at booking time). Each slot is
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
    meeting_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    booked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    instructor: Mapped["User"] = relationship(foreign_keys=[instructor_id])
    student: Mapped["User | None"] = relationship(foreign_keys=[student_id])
