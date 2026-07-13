import enum
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.batch import BatchStatus, DeliveryMode
from app.models.taxonomy import (
    Category,
    Tag,
    Tool,
    ToolKind,
    classroom_tags,
    classroom_tools,
)

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.lead_form import LeadForm


class ClassroomStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"


class Classroom(Base):
    """A sellable bundle of existing courses (e.g. "AWS Training"), run as its
    own scheduled batches (online or offline) -- distinct from a Course
    (single sellable item) and from a LearningPath (a free curated browsing
    list with no price or batches of its own, either TECHNOLOGY or
    CAREER_TRACK kind)."""

    __tablename__ = "classrooms"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    status: Mapped[ClassroomStatus] = mapped_column(
        Enum(ClassroomStatus, name="classroom_status"), default=ClassroomStatus.DRAFT
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id"), nullable=True
    )
    # Whether finishing every course in this Classroom awards a Certificate
    # (see app/models/certificate.py). Default True, same reasoning as
    # Course.certificate_enabled.
    certificate_enabled: Mapped[bool] = mapped_column(Boolean, default=True)

    # --- Landing-page marketing copy (all admin-editable, all public) ---
    duration_text: Mapped[str | None] = mapped_column(String(100), nullable=True)
    rating: Mapped[Decimal | None] = mapped_column(Numeric(2, 1), nullable=True)
    rating_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    learners_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Mirrors Course.highlights/who_this_is_for/prerequisites (see course.py).
    highlights: Mapped[list[str]] = mapped_column(JSON, default=list)
    who_this_is_for: Mapped[list[str]] = mapped_column(JSON, default=list)
    prerequisites: Mapped[list[str]] = mapped_column(JSON, default=list)
    # Plain-text skill bullets for the "skills & tools" section, distinct
    # from the icon-bearing `tools` (software/certs) below.
    skills_covered: Mapped[list[str]] = mapped_column(JSON, default=list)
    # list[{"label": str, "value": str}] -- stat chips shown in the hero band.
    hero_stats: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # list[{"label": str, "value": str, "description": str | None}] -- the
    # "career opportunity" market-stats section further down the page. Kept
    # separate from hero_stats even though same shape, since they're managed
    # and rendered independently.
    market_stats: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # list[{"label": str, "percentage": int}] -- learner demographic breakdown.
    batch_profile: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # list[{"title": str, "description": str}]
    career_support_features: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # list[{"question": str, "answer": str}]
    faqs: Mapped[list[dict]] = mapped_column(JSON, default=list)
    financing_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    installment_amount: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    installment_months: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # --- Gated brochure/content download ---
    brochure_file_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    brochure_file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Which LeadForm (if any) must be filled before the brochure download is
    # released. Null means the download is ungated.
    lead_form_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("lead_forms.id"), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    category: Mapped[Category | None] = relationship()
    tags: Mapped[list[Tag]] = relationship(secondary=classroom_tags)
    tools: Mapped[list[Tool]] = relationship(secondary=classroom_tools)
    lead_form: Mapped["LeadForm | None"] = relationship()

    @property
    def tool_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.TOOL]

    @property
    def cert_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.CERT]

    @property
    def hiring_partners(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.HIRING_PARTNER]

    @property
    def financing_partners(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.FINANCING_PARTNER]
    items: Mapped[list["ClassroomCourse"]] = relationship(
        back_populates="classroom", cascade="all, delete-orphan", order_by="ClassroomCourse.order"
    )
    batches: Mapped[list["ClassroomBatch"]] = relationship(
        back_populates="classroom", cascade="all, delete-orphan", order_by="ClassroomBatch.start_date"
    )
    testimonials: Mapped[list["ClassroomTestimonial"]] = relationship(
        back_populates="classroom",
        cascade="all, delete-orphan",
        order_by="ClassroomTestimonial.order",
    )


class ClassroomCourse(Base):
    __tablename__ = "classroom_courses"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    classroom_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("classrooms.id"))
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"))
    order: Mapped[int] = mapped_column(Integer, default=0)

    classroom: Mapped[Classroom] = relationship(back_populates="items")
    course: Mapped["Course"] = relationship()


class ClassroomBatch(Base):
    __tablename__ = "classroom_batches"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    classroom_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("classrooms.id"))
    title: Mapped[str] = mapped_column(String(255))
    delivery_mode: Mapped[DeliveryMode] = mapped_column(
        Enum(DeliveryMode, name="classroom_delivery_mode")
    )
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Required-when-OFFLINE is enforced at the schema layer, not the DB.
    location: Mapped[str | None] = mapped_column(String(500), nullable=True)
    max_seats: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[BatchStatus] = mapped_column(
        Enum(BatchStatus, name="classroom_batch_status"), default=BatchStatus.SCHEDULED
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    classroom: Mapped[Classroom] = relationship(back_populates="batches")


class ClassroomTestimonial(Base):
    __tablename__ = "classroom_testimonials"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    classroom_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("classrooms.id"))
    author_name: Mapped[str] = mapped_column(String(255))
    author_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    author_company: Mapped[str | None] = mapped_column(String(255), nullable=True)
    photo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    quote: Mapped[str] = mapped_column(Text)
    order: Mapped[int] = mapped_column(Integer, default=0)

    classroom: Mapped[Classroom] = relationship(back_populates="testimonials")
