import enum
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import JSON, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.taxonomy import Category, Tag, Tool, ToolKind, learning_path_tags, learning_path_tools

if TYPE_CHECKING:
    from app.models.course import Course


class LearningPathStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"


class LearningPathKind(str, enum.Enum):
    """A learning path is either organized around a subject (TECHNOLOGY, e.g.
    "Cloud") or around a job title (CAREER_TRACK, e.g. "Cloud Administrator")
    -- same shape and admin/public catalog UI either way, distinguished only
    by this field for filtering/labeling."""

    TECHNOLOGY = "TECHNOLOGY"
    CAREER_TRACK = "CAREER_TRACK"


class LearningPath(Base):
    __tablename__ = "learning_paths"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    status: Mapped[LearningPathStatus] = mapped_column(
        Enum(LearningPathStatus, name="learning_path_status"), default=LearningPathStatus.DRAFT
    )
    kind: Mapped[LearningPathKind] = mapped_column(
        Enum(LearningPathKind, name="learning_path_kind"), default=LearningPathKind.TECHNOLOGY
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id"), nullable=True
    )
    # Public detail page content (all optional; each section is hidden while
    # empty). outcomes: list of "you'll be able to..." lines; faqs: list of
    # {"question", "answer"} dicts.
    outcomes: Mapped[list[str]] = mapped_column(JSON, default=list)
    audience: Mapped[str | None] = mapped_column(Text, nullable=True)
    prerequisites: Mapped[str | None] = mapped_column(Text, nullable=True)
    faqs: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # "Jobs this path prepares you for" (PATH-08/09): [{"title", "summary",
    # "experience"}] shown on the public page, and lowercase keywords matched
    # against job titles on our job board (app/services/path_jobs.py).
    job_roles: Mapped[list[dict]] = mapped_column(JSON, default=list, server_default="[]")
    job_keywords: Mapped[list[str]] = mapped_column(JSON, default=list, server_default="[]")
    # The whole path in one payment, in INR (CP-01); null = not sold as a whole.
    # Career tracks only (services/path_purchase.py).
    price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    items: Mapped[list["LearningPathCourse"]] = relationship(
        back_populates="learning_path",
        cascade="all, delete-orphan",
        order_by="LearningPathCourse.order",
    )
    category: Mapped[Category | None] = relationship()
    tags: Mapped[list[Tag]] = relationship(secondary=learning_path_tags)
    tools: Mapped[list[Tool]] = relationship(secondary=learning_path_tools)

    @property
    def tool_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.TOOL]

    @property
    def cert_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.CERT]


class LearningPathCourse(Base):
    __tablename__ = "learning_path_courses"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    learning_path_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("learning_paths.id"))
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"))
    order: Mapped[int] = mapped_column(Integer, default=0)
    # Roadmap stage label, e.g. "Stage 1 · Foundations". Consecutive courses
    # with the same label are grouped on the public page; null = no heading.
    stage: Mapped[str | None] = mapped_column(String(120), nullable=True)

    learning_path: Mapped[LearningPath] = relationship(back_populates="items")
    course: Mapped["Course"] = relationship()
