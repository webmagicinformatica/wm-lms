import enum
import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Course, Section
    from app.models.user import User


class LabResourceType(str, enum.Enum):
    EXTERNAL_LINK = "EXTERNAL_LINK"
    FILE = "FILE"


class Lab(Base):
    """Standalone, reusable content — owned by its author, not by any one course.
    Where it appears (which course/section, in what order) lives in `CourseLabAttachment`.

    `description` is rich-text HTML, same role as Lesson.body_content -- the
    actual step-by-step instructions a student reads on the lab page (kept
    under its original column name since a lot of real content already lives
    there, authored via the course-editor's rich text field). Downloadable
    files/external links (e.g. starter code, a sandbox link) are
    supplementary, so they live in `resources` alongside it rather than being
    the lab's only content."""

    __tablename__ = "labs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Instructor-entered estimate (no video to derive it from, unlike Lesson) --
    # feeds into the course's total_duration_seconds alongside lessons/quizzes.
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)

    instructor: Mapped["User"] = relationship()
    course_links: Mapped[list["CourseLabAttachment"]] = relationship(
        back_populates="lab", cascade="all, delete-orphan"
    )
    resources: Mapped[list["LabResource"]] = relationship(
        back_populates="lab", cascade="all, delete-orphan"
    )


class LabResource(Base):
    """A reference doc or external link attached to one specific Lab -- same
    shape/purpose as Lesson.resources, just scoped to a Lab instead."""

    __tablename__ = "lab_resources"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    lab_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("labs.id"))
    title: Mapped[str] = mapped_column(String(255))
    type: Mapped[LabResourceType] = mapped_column(Enum(LabResourceType, name="lab_resource_type"))
    url: Mapped[str] = mapped_column(String(1024))
    order: Mapped[int] = mapped_column(Integer, default=0)

    lab: Mapped[Lab] = relationship(back_populates="resources")


class CourseLabAttachment(Base):
    """Attaches a reusable Lab to a Course (optionally to one of its sections) at a
    given position. The same Lab can be attached to multiple courses."""

    __tablename__ = "course_lab_attachments"
    __table_args__ = (UniqueConstraint("course_id", "lab_id", name="uq_course_lab"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"))
    section_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("sections.id"), nullable=True)
    lab_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("labs.id"))
    order: Mapped[int] = mapped_column(Integer, default=0)

    course: Mapped["Course"] = relationship(back_populates="lab_attachments")
    section: Mapped["Section | None"] = relationship()
    lab: Mapped[Lab] = relationship(back_populates="course_links")
