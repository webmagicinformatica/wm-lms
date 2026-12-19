import enum
import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.core.rich_text import clean_content_html, clean_rich_html
from app.database import Base
from app.models.lab import CourseLabAttachment
from app.models.reference_document import CourseReferenceDocAttachment
from app.models.taxonomy import Category, Tag, Tool, ToolKind, course_tags, course_tools
from app.models.user import User


class CourseStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    ARCHIVED = "ARCHIVED"
    # Planned course: listed (with a badge) on learning paths and
    # certification tracks and has a public page with a waitlist, but can't
    # be enrolled in or bought, and isn't in the main catalog.
    COMING_SOON = "COMING_SOON"


class LessonType(str, enum.Enum):
    VIDEO = "VIDEO"
    TEXT = "TEXT"


class VideoProvider(str, enum.Enum):
    YOUTUBE = "YOUTUBE"
    VIMEO = "VIMEO"
    S3 = "S3"


class QuizQuestionType(str, enum.Enum):
    MCQ = "MCQ"
    TRUE_FALSE = "TRUE_FALSE"
    MATCH = "MATCH"
    FILL_BLANK = "FILL_BLANK"


class LessonResourceType(str, enum.Enum):
    EXTERNAL_LINK = "EXTERNAL_LINK"
    FILE = "FILE"


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)

    @validates("description")
    def _clean_description(self, _key: str, value: str | None) -> str | None:
        # P10-01: shown as HTML (also inside catalog cards), so cleaned on every write; no pictures or embeds.
        return clean_rich_html(value)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    status: Mapped[CourseStatus] = mapped_column(
        Enum(CourseStatus, name="course_status"), default=CourseStatus.DRAFT
    )
    # When subscribers were told this course launched (null = not yet). Set
    # once, so re-publishing never announces a course twice.
    new_course_notified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id"), nullable=True
    )
    # Whether an active monthly subscription (any plan) unlocks this course.
    # False means it's always a separate purchase, subscription or not --
    # for flagship/one-off courses the business doesn't want bundled in.
    included_in_subscription: Mapped[bool] = mapped_column(Boolean, default=True)
    # Whether finishing every lesson in this course awards a Certificate (see
    # app/models/certificate.py). Default True to match the course page's
    # long-standing "certificate of completion" marketing copy; turn off for
    # e.g. free preview/taster courses that shouldn't hand out a certificate.
    certificate_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    # Extra bullet points the instructor/admin can add to the "This course
    # includes" list on the course page, on top of the auto-computed ones
    # (lesson count, certificate, etc).
    highlights: Mapped[list[str]] = mapped_column(JSON, default=list)
    # Extra bullets for "This course includes" on the course page, after the
    # automatic ones (lessons, quizzes, labs, certificate...).
    includes: Mapped[list[str]] = mapped_column(JSON, default=list, server_default="[]")
    # Course-page copy: who the course targets, what a student should already
    # know, and what they'll be able to do after finishing it.
    who_this_is_for: Mapped[list[str]] = mapped_column(JSON, default=list)
    prerequisites: Mapped[list[str]] = mapped_column(JSON, default=list)
    learning_outcomes: Mapped[list[str]] = mapped_column(JSON, default=list)
    # Search-engine overrides for the public course page's <title> and meta
    # description (course editor > SEO tab). Null falls back to the course
    # title/description.
    seo_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    seo_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    instructor: Mapped["User"] = relationship()
    category: Mapped[Category | None] = relationship()
    tags: Mapped[list[Tag]] = relationship(secondary=course_tags)
    tools: Mapped[list[Tool]] = relationship(secondary=course_tools)

    @property
    def tool_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.TOOL]

    @property
    def cert_items(self) -> list[Tool]:
        return [t for t in self.tools if t.kind == ToolKind.CERT]

    sections: Mapped[list["Section"]] = relationship(
        back_populates="course", cascade="all, delete-orphan", order_by="Section.order"
    )
    lab_attachments: Mapped[list["CourseLabAttachment"]] = relationship(
        back_populates="course", cascade="all, delete-orphan", order_by="CourseLabAttachment.order"
    )
    reference_doc_attachments: Mapped[list["CourseReferenceDocAttachment"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="CourseReferenceDocAttachment.order",
    )


class Section(Base):
    __tablename__ = "sections"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"))
    title: Mapped[str] = mapped_column(String(255))
    order: Mapped[int] = mapped_column(Integer, default=0)

    course: Mapped[Course] = relationship(back_populates="sections")
    lesson_links: Mapped[list["SectionLesson"]] = relationship(
        back_populates="section", cascade="all, delete-orphan", order_by="SectionLesson.order"
    )
    quiz_links: Mapped[list["SectionQuiz"]] = relationship(
        back_populates="section", cascade="all, delete-orphan", order_by="SectionQuiz.order"
    )


class Lesson(Base):
    """Standalone, reusable content — owned by its author, not by any one course.
    Where it appears (which section(s), in what order) lives in `SectionLesson`."""

    __tablename__ = "lessons"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(255))
    # Stable content key from the content library (P10-02), e.g. "core-git.01"; importers match on it.
    key: Mapped[str | None] = mapped_column(String(128), nullable=True, unique=True, index=True)
    type: Mapped[LessonType] = mapped_column(Enum(LessonType, name="lesson_type"))
    video_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    video_provider: Mapped[VideoProvider | None] = mapped_column(
        Enum(VideoProvider, name="video_provider"), nullable=True
    )
    body_content: Mapped[str | None] = mapped_column(Text, nullable=True)

    @validates("body_content")
    def _clean_body_content(self, _key: str, value: str | None) -> str | None:
        return clean_content_html(value)  # P10-01: shown as HTML, so cleaned on every write
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_preview: Mapped[bool] = mapped_column(default=False)
    # A related video from our YouTube channel (P6-06), shown under the lesson
    # with a lite player; separate from video_url, the lesson's own video.
    youtube_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    instructor: Mapped["User"] = relationship()
    section_links: Mapped[list["SectionLesson"]] = relationship(
        back_populates="lesson", cascade="all, delete-orphan"
    )
    resources: Mapped[list["LessonResource"]] = relationship(
        back_populates="lesson", cascade="all, delete-orphan", order_by="LessonResource.order"
    )
    # Other-language versions of video_url (Phase 9c: Hindi), loaded with the lesson.
    video_tracks: Mapped[list["LessonVideoTrack"]] = relationship(
        back_populates="lesson", cascade="all, delete-orphan", passive_deletes=True, lazy="selectin",
        order_by="LessonVideoTrack.lang",
    )


# Languages a lesson video can have besides English (the lesson's own video_url).
VIDEO_TRACK_LANGS = {"hi": "हिन्दी"}


class LessonVideoTrack(Base):
    """Another language's version of a lesson's video (Phase 9c, owner 13 Dec
    2026): same scenes, other narration and captions. Written only by the
    video pipeline (POST /api/video-pipeline/lessons/{id}/tracks/{lang}/...),
    always a Blob upload video-pipeline/{lesson_id}/{upload_id}.mp4 with its
    .vtt and .chapters.vtt. The player shows a language picker when a lesson
    has one; English stays Lesson.video_url."""

    __tablename__ = "lesson_video_tracks"
    __table_args__ = (UniqueConstraint("lesson_id", "lang", name="uq_lesson_video_track_lang"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    lesson_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    lang: Mapped[str] = mapped_column(String(8))
    # Set once attached; None while only an upload link has been handed out.
    video_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # The latest upload link handed out (attach must name it).
    upload_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    attached_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    lesson: Mapped[Lesson] = relationship(back_populates="video_tracks")


class SectionLesson(Base):
    """Attaches a reusable Lesson to a Section at a given position. The same Lesson
    can be attached to multiple sections (even across different courses)."""

    __tablename__ = "section_lessons"
    __table_args__ = (UniqueConstraint("section_id", "lesson_id", name="uq_section_lesson"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("sections.id"))
    lesson_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lessons.id"))
    order: Mapped[int] = mapped_column(Integer, default=0)

    section: Mapped[Section] = relationship(back_populates="lesson_links")
    lesson: Mapped[Lesson] = relationship(back_populates="section_links")


class LessonResource(Base):
    """A link or downloadable file attached to one specific Lesson. Unlike
    Lab/ReferenceDocument, this isn't reusable content shared across lessons
    -- it's authored for this lesson alone, so it points at lesson_id
    directly rather than going through a separate attachment/join table."""

    __tablename__ = "lesson_resources"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    lesson_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lessons.id"))
    title: Mapped[str] = mapped_column(String(255))
    type: Mapped[LessonResourceType] = mapped_column(Enum(LessonResourceType, name="lesson_resource_type"))
    url: Mapped[str] = mapped_column(String(1024))
    order: Mapped[int] = mapped_column(Integer, default=0)

    lesson: Mapped[Lesson] = relationship(back_populates="resources")


class Quiz(Base):
    """Standalone, reusable content -- owned by its author, not by any one
    course. Where it appears (which section(s), in what order) lives in
    `SectionQuiz`. Holds an ordered list of QuizQuestion rows."""

    __tablename__ = "quizzes"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    instructor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_preview: Mapped[bool] = mapped_column(Boolean, default=False)
    # Instructor-entered estimate (no video to derive it from, unlike Lesson) --
    # feeds into the course's total_duration_seconds alongside lessons/labs.
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    instructor: Mapped["User"] = relationship()
    questions: Mapped[list["QuizQuestion"]] = relationship(
        back_populates="quiz", cascade="all, delete-orphan", order_by="QuizQuestion.order"
    )
    section_links: Mapped[list["SectionQuiz"]] = relationship(
        back_populates="quiz", cascade="all, delete-orphan"
    )
    resources: Mapped[list["QuizResource"]] = relationship(
        back_populates="quiz", cascade="all, delete-orphan"
    )


class QuizResource(Base):
    """A reference doc or external link attached to one specific Quiz -- same
    shape/purpose as Lesson.resources, just scoped to a Quiz instead."""

    __tablename__ = "quiz_resources"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    quiz_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("quizzes.id"))
    title: Mapped[str] = mapped_column(String(255))
    type: Mapped[LessonResourceType] = mapped_column(Enum(LessonResourceType, name="quiz_resource_type"))
    url: Mapped[str] = mapped_column(String(1024))
    order: Mapped[int] = mapped_column(Integer, default=0)

    quiz: Mapped[Quiz] = relationship(back_populates="resources")


class QuizQuestion(Base):
    """One question within a Quiz. `data` holds the type-specific payload
    (options/correct answer) -- shape depends on `type`, validated at the API
    layer rather than with a column per question type:
      MCQ / FILL_BLANK: {"options": [str, ...], "correct_index": int}
      TRUE_FALSE:       {"correct": bool}
      MATCH:            {"pairs": [{"left": str, "right": str}, ...]}
    """

    __tablename__ = "quiz_questions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    quiz_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("quizzes.id"))
    type: Mapped[QuizQuestionType] = mapped_column(Enum(QuizQuestionType, name="quiz_question_type"))
    prompt: Mapped[str] = mapped_column(Text)
    data: Mapped[dict] = mapped_column(JSON)
    order: Mapped[int] = mapped_column(Integer, default=0)
    # Shown to the student on the post-submit scorecard (both exam and
    # practice mode) and via the practice-mode instant-check endpoint --
    # never sent as part of the pre-answer QuizQuestionPublicRead payload.
    explanation: Mapped[str | None] = mapped_column(Text, nullable=True)

    quiz: Mapped[Quiz] = relationship(back_populates="questions")


class SectionQuiz(Base):
    """Attaches a reusable Quiz to a Section at a given position. The same
    Quiz can be attached to multiple sections (even across different
    courses)."""

    __tablename__ = "section_quizzes"
    __table_args__ = (UniqueConstraint("section_id", "quiz_id", name="uq_section_quiz"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("sections.id"))
    quiz_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("quizzes.id"))
    order: Mapped[int] = mapped_column(Integer, default=0)

    section: Mapped[Section] = relationship(back_populates="quiz_links")
    quiz: Mapped[Quiz] = relationship(back_populates="section_links")
