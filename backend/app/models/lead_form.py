import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class LeadFieldType(str, enum.Enum):
    TEXT = "TEXT"
    EMAIL = "EMAIL"
    PHONE = "PHONE"
    TEXTAREA = "TEXTAREA"
    SELECT = "SELECT"
    CHECKBOX = "CHECKBOX"


class LeadForm(Base):
    """A reusable, admin-built lead-capture form (name/email/phone or any
    custom set of fields) that gates a Classroom's brochure/content download.
    A single LeadForm can be attached to many Classrooms (see
    Classroom.lead_form_id); LeadSubmission.classroom_id records which
    classroom a given submission actually came through."""

    __tablename__ = "lead_forms"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    fields: Mapped[list["LeadFormField"]] = relationship(
        back_populates="lead_form", cascade="all, delete-orphan", order_by="LeadFormField.order"
    )


class LeadFormField(Base):
    __tablename__ = "lead_form_fields"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    lead_form_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lead_forms.id"))
    label: Mapped[str] = mapped_column(String(255))
    # Machine key the submitted value is keyed by in LeadSubmission.data,
    # e.g. "phone_number". Unique per form, enforced at the schema layer.
    field_key: Mapped[str] = mapped_column(String(100))
    field_type: Mapped[LeadFieldType] = mapped_column(Enum(LeadFieldType, name="lead_field_type"))
    required: Mapped[bool] = mapped_column(Boolean, default=True)
    order: Mapped[int] = mapped_column(Integer, default=0)
    # Only meaningful when field_type == SELECT.
    options: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)

    lead_form: Mapped[LeadForm] = relationship(back_populates="fields")


class LeadSubmission(Base):
    __tablename__ = "lead_submissions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    lead_form_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lead_forms.id"))
    classroom_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("classrooms.id"), nullable=True
    )
    # field_key -> submitted value, shaped by the form's fields at submit time.
    data: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    lead_form: Mapped[LeadForm] = relationship()
