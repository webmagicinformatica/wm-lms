import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.taxonomy import Category, Tag, Tool, ToolKind, event_tags, event_tools

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.classroom import Classroom


class EventType(str, enum.Enum):
    BATCH_ANNOUNCEMENT = "BATCH_ANNOUNCEMENT"
    DEMO_LECTURE = "DEMO_LECTURE"


class Event(Base):
    __tablename__ = "events"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    type: Mapped[EventType] = mapped_column(Enum(EventType, name="event_type"))
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    course_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("courses.id"), nullable=True)
    classroom_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("classrooms.id"), nullable=True)
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id"), nullable=True
    )
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    meeting_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    # Populated by create_meet_event() when the event is created (see
    # api/routes/events.py::create_event) -- lets register_for_event add each
    # registrant as an attendee, and delete_event remove the invite.
    google_event_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    course: Mapped["Course | None"] = relationship()
    classroom: Mapped["Classroom | None"] = relationship()
    category: Mapped[Category | None] = relationship()
    tags: Mapped[list[Tag]] = relationship(secondary=event_tags)
    tools: Mapped[list[Tool]] = relationship(secondary=event_tools)

    @property
    def tool_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.TOOL]

    @property
    def cert_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.CERT]
