import enum
import uuid
from datetime import date, datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import JSON, Boolean, Date, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.taxonomy import Category, Tag, Tool, ToolKind, certification_tags, certification_tools

if TYPE_CHECKING:
    from app.models.course import Course


class CertificationStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"


class Certification(Base):
    __tablename__ = "certifications"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    status: Mapped[CertificationStatus] = mapped_column(
        Enum(CertificationStatus, name="certification_status"), default=CertificationStatus.DRAFT
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id"), nullable=True
    )
    # Public detail page content (all optional; each section/tile is hidden
    # while empty). Exam code and level live on the linked CERT tool
    # (tools.exam_code/level), shared with learning path pages.
    exam_duration: Mapped[str | None] = mapped_column(String(100), nullable=True)
    exam_questions: Mapped[str | None] = mapped_column(String(150), nullable=True)
    exam_fee: Mapped[str | None] = mapped_column(String(100), nullable=True)
    exam_delivery: Mapped[str | None] = mapped_column(String(150), nullable=True)
    official_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    facts_checked_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    # "Book with <provider> when your practice scores are consistently above N%".
    practice_target_percent: Mapped[int | None] = mapped_column(Integer, nullable=True)
    no_coding: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    # [{"name", "weight_percent", "course_id"}] -- exam sections from the guide.
    exam_domains: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # "Am I ready?" self-check statements; threshold = ticks needed for the
    # "go straight to the exam prep" recommendation (null = 80% of them).
    readiness_items: Mapped[list[str]] = mapped_column(JSON, default=list)
    readiness_threshold: Mapped[int | None] = mapped_column(Integer, nullable=True)
    faqs: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # "Jobs this path prepares you for" (PATH-08/09): [{"title", "summary",
    # "experience"}] shown on the public page, and lowercase keywords matched
    # against job titles on our job board (app/services/path_jobs.py).
    job_roles: Mapped[list[dict]] = mapped_column(JSON, default=list, server_default="[]")
    job_keywords: Mapped[list[str]] = mapped_column(JSON, default=list, server_default="[]")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    items: Mapped[list["CertificationCourse"]] = relationship(
        back_populates="certification",
        cascade="all, delete-orphan",
        order_by="CertificationCourse.order",
    )
    category: Mapped[Category | None] = relationship()
    tags: Mapped[list[Tag]] = relationship(secondary=certification_tags)
    tools: Mapped[list[Tool]] = relationship(secondary=certification_tools)

    @property
    def tool_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.TOOL]

    @property
    def cert_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.CERT]


class CertificationCourse(Base):
    __tablename__ = "certification_courses"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    certification_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("certifications.id"))
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"))
    order: Mapped[int] = mapped_column(Integer, default=0)
    # Prep-plan step label, e.g. "Foundations" or "Exam prep" (shown as
    # "Step N · <stage>"); null = just "Step N".
    stage: Mapped[str | None] = mapped_column(String(120), nullable=True)

    certification: Mapped[Certification] = relationship(back_populates="items")
    course: Mapped["Course"] = relationship()
