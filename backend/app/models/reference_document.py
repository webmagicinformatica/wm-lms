import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Course, Section
    from app.models.user import User


class ReferenceDocument(Base):
    """Standalone, reusable content — owned by its author, not by any one course.
    Where it appears (which course/section, in what order) lives in
    `CourseReferenceDocAttachment`."""

    __tablename__ = "reference_documents"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(255))
    file_url: Mapped[str] = mapped_column(String(1024))
    file_type: Mapped[str] = mapped_column(String(50))

    instructor: Mapped["User"] = relationship()
    course_links: Mapped[list["CourseReferenceDocAttachment"]] = relationship(
        back_populates="reference_document", cascade="all, delete-orphan"
    )


class CourseReferenceDocAttachment(Base):
    """Attaches a reusable ReferenceDocument to a Course (optionally to one of its
    sections) at a given position. The same document can be attached to multiple
    courses."""

    __tablename__ = "course_reference_doc_attachments"
    __table_args__ = (
        UniqueConstraint("course_id", "reference_document_id", name="uq_course_reference_doc"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"))
    section_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("sections.id"), nullable=True)
    reference_document_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("reference_documents.id"))
    order: Mapped[int] = mapped_column(Integer, default=0)

    course: Mapped["Course"] = relationship(back_populates="reference_doc_attachments")
    section: Mapped["Section | None"] = relationship()
    reference_document: Mapped[ReferenceDocument] = relationship(back_populates="course_links")
