import enum
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.taxonomy import Category, Tag, job_tags

if TYPE_CHECKING:
    from app.models.user import User


class JobStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"


class EmploymentType(str, enum.Enum):
    FULL_TIME = "FULL_TIME"
    PART_TIME = "PART_TIME"
    CONTRACT = "CONTRACT"
    INTERNSHIP = "INTERNSHIP"
    FREELANCE = "FREELANCE"


class WorkMode(str, enum.Enum):
    REMOTE = "REMOTE"
    HYBRID = "HYBRID"
    ONSITE = "ONSITE"


class ApplyMethod(str, enum.Enum):
    EXTERNAL_LINK = "EXTERNAL_LINK"
    EMAIL = "EMAIL"


class JobOpportunity(Base):
    """An admin-posted job listing, visible to Premium subscribers only.
    Applying happens off-platform via apply_url/apply_email -- there is no
    in-app application tracking, this is a passive listing board."""

    __tablename__ = "job_opportunities"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    company_name: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    employment_type: Mapped[EmploymentType] = mapped_column(
        Enum(EmploymentType, name="job_employment_type")
    )
    work_mode: Mapped[WorkMode] = mapped_column(
        Enum(WorkMode, name="job_work_mode"), default=WorkMode.ONSITE
    )
    logo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    # All four optional/nullable -- an admin may not want to disclose salary
    # or may not have an experience band to state. Rendered as a range on the
    # frontend; either bound alone is still shown (e.g. "5+ years").
    salary_min: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    salary_max: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    salary_currency: Mapped[str] = mapped_column(String(3), default="INR")
    experience_min_years: Mapped[int | None] = mapped_column(Integer, nullable=True)
    experience_max_years: Mapped[int | None] = mapped_column(Integer, nullable=True)
    apply_method: Mapped[ApplyMethod] = mapped_column(Enum(ApplyMethod, name="job_apply_method"))
    # Exactly one of apply_url / apply_email is set, matching apply_method --
    # enforced at the schema layer.
    apply_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    apply_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[JobStatus] = mapped_column(Enum(JobStatus, name="job_status"), default=JobStatus.DRAFT)
    category_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("categories.id"), nullable=True)
    posted_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    category: Mapped[Category | None] = relationship()
    tags: Mapped[list[Tag]] = relationship(secondary=job_tags)
    posted_by: Mapped["User"] = relationship()
