import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.core.rich_text import clean_content_html
from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Course, Section
    from app.models.user import User


class LabResourceType(str, enum.Enum):
    EXTERNAL_LINK = "EXTERNAL_LINK"
    FILE = "FILE"


class LabVideoProvider(str, enum.Enum):
    """Separate from Lesson's VideoProvider (its own Postgres enum type,
    lab_video_provider) -- same duplication-per-content-type pattern as
    LabResourceType/LessonResourceType elsewhere in this codebase, so Lab
    doesn't take a runtime dependency on app.models.course (which itself
    imports from app.models.lab, so a real import here would be circular)."""

    YOUTUBE = "YOUTUBE"
    VIMEO = "VIMEO"
    S3 = "S3"


class Lab(Base):
    """Standalone, reusable content — owned by its author, not by any one course.
    Where it appears (which course/section, in what order) lives in `CourseLabAttachment`.

    `description` is rich-text HTML, same role as Lesson.body_content -- the
    actual step-by-step instructions a student reads on the lab page (kept
    under its original column name since a lot of real content already lives
    there, authored via the course-editor's rich text field). `video_url` is
    optional and independent of it -- a lab can have a video walkthrough, the
    written instructions, both, or neither, same as Lesson. Downloadable
    files/external links (e.g. starter code, a sandbox link) are
    supplementary, so they live in `resources` alongside it rather than being
    the lab's only content."""

    __tablename__ = "labs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(255))
    # Stable content key (P10-02), e.g. "azure-foundation.lab-setup"; importers match on it.
    key: Mapped[str | None] = mapped_column(String(128), nullable=True, unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    video_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)

    @validates("description")
    def _clean_description(self, _key: str, value: str | None) -> str | None:
        return clean_content_html(value)  # P10-01: shown as HTML, so cleaned on every write
    video_provider: Mapped[LabVideoProvider | None] = mapped_column(
        Enum(LabVideoProvider, name="lab_video_provider"), nullable=True
    )
    # Instructor-entered estimate, used as a fallback for non-video labs (or
    # if the YouTube lookup fails) -- overwritten by the real video length
    # when video_url points at a YouTube video, same as Lesson. Feeds into
    # the course's total_duration_seconds alongside lessons/quizzes.
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Same carve-out as Lesson/Quiz.is_preview: anyone (even logged out) may
    # open a preview lab, so a free-preview section can include its lab.
    is_preview: Mapped[bool] = mapped_column(Boolean, default=False)
    # Optional interactive practice that runs in the student's browser (a
    # simulated Docker terminal, a practice AI chat...), shown on the lab
    # page above the written instructions. The value is a lab key from the
    # frontend's lib/sim/labs registry, e.g. "docker-first-container".
    simulator: Mapped[str | None] = mapped_column(String(64), nullable=True)

    instructor: Mapped["User"] = relationship()
    course_links: Mapped[list["CourseLabAttachment"]] = relationship(
        back_populates="lab", cascade="all, delete-orphan"
    )
    resources: Mapped[list["LabResource"]] = relationship(
        back_populates="lab", cascade="all, delete-orphan"
    )
    # Other-language versions of a pipeline walkthrough video (P9-30: Hindi), loaded with the lab.
    video_tracks: Mapped[list["LabVideoTrack"]] = relationship(
        back_populates="lab", cascade="all, delete-orphan", passive_deletes=True, lazy="selectin",
        order_by="LabVideoTrack.lang",
    )

    @property
    def video_languages(self) -> list[str]:
        """Languages with an attached video besides English (never triggers a load)."""
        return [t.lang for t in self.__dict__.get("video_tracks") or [] if t.video_url]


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


def _now() -> datetime:
    return datetime.now(timezone.utc)


class LabVideoTrack(Base):
    """Another language's version of a lab's walkthrough video (P9-30, owner
    15 Dec 2026), the lab twin of LessonVideoTrack. Written only by the video
    pipeline (POST /api/video-pipeline/labs/{id}/tracks/{lang}/...), always a
    Blob upload video-pipeline/labs/{lab_id}/{upload_id}.mp4 with its .vtt
    and .chapters.vtt. English stays Lab.video_url."""

    __tablename__ = "lab_video_tracks"
    __table_args__ = (UniqueConstraint("lab_id", "lang", name="uq_lab_video_track_lang"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    lab_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("labs.id", ondelete="CASCADE"), index=True)
    lang: Mapped[str] = mapped_column(String(8))
    # Set once attached; None while only an upload link has been handed out.
    video_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # The latest upload link handed out (attach must name it).
    upload_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    attached_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    lab: Mapped[Lab] = relationship(back_populates="video_tracks")


class VideoPipelineLab(Base):
    """P9-30: the video pipeline's upload state for one lab's English
    walkthrough. Labs are never claimed (the pipeline names each lab by id and
    can only fill a lab with no video); upload_id names the latest Blob upload
    (video-pipeline/labs/{lab_id}/{upload_id}.mp4), attached_at starts the
    3-day window in which the pipeline may still replace its own video."""

    __tablename__ = "video_pipeline_labs"

    lab_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("labs.id", ondelete="CASCADE"), primary_key=True)
    upload_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    attached_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # P8-40: the YouTube video `clear_youtube_lab_videos` took off this lab
    # (old dabeer.ai branding), kept so `restore_youtube_lab_videos` can put
    # it back. Never printed: some of those videos are unlisted.
    youtube_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    # LV-15: an admin-approved window (`rerender_video_labs`) in which the pipeline may replace this lab's own Blob
    # video after the 3-day window; the next attach clears it.
    rerender_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
