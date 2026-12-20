from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.course import (
    Course,
    CourseStatus,
    Lesson,
    LessonType,
    Section,
    SectionLesson,
    VideoProvider,
)
from app.models.homepage_settings import BRAND_INSTRUCTOR_NAME
from app.schemas.lab import AttachedLabRead, LabPublicRead
from app.schemas.lesson_resource import LessonResourcePublicRead
from app.schemas.quiz import AttachedQuizRead, QuizSummaryPublicRead
from app.schemas.reference_document import AttachedReferenceDocRead, ReferenceDocumentPublicRead
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead, certs_field, tools_field
from app.schemas.video_track import VideoTrackRead, learner_video_tracks
from app.services.course_progress import CompletedIds, ItemCounts
from app.services.storage import playable_captions_url, playable_chapters_url, playable_video_url
from app.services.youtube import YoutubeUrl


class ReorderItem(BaseModel):
    id: UUID
    order: int


class SectionContentReorderItem(BaseModel):
    """One lesson, quiz or lab in a section's mixed curriculum order."""

    kind: Literal["lesson", "quiz", "lab"]
    id: UUID
    order: int


# --- Lesson ---
# Lesson is standalone, reusable content (owned by instructor_id, not by a
# course). Where it appears — which section(s), at what position — lives on
# SectionLesson attachment rows, not on the Lesson itself.


class LessonCreate(BaseModel):
    title: str
    type: LessonType
    video_url: str | None = None
    video_provider: VideoProvider | None = None
    body_content: str | None = None
    duration_seconds: int | None = None
    is_preview: bool = False
    youtube_url: YoutubeUrl = None
    order: int = 0  # only used by the section-scoped convenience create route


class LessonUpdate(BaseModel):
    title: str | None = None
    type: LessonType | None = None
    video_url: str | None = None
    video_provider: VideoProvider | None = None
    body_content: str | None = None
    duration_seconds: int | None = None
    is_preview: bool | None = None
    youtube_url: YoutubeUrl = None


class LessonRead(BaseModel):
    id: UUID
    instructor_id: UUID
    title: str
    type: LessonType
    video_url: str | None
    video_provider: VideoProvider | None
    body_content: str | None
    duration_seconds: int | None
    is_preview: bool
    youtube_url: str | None = None
    # Stable content-library key (P10-02), read-only: set by the importers, never edited in the UI.
    key: str | None = None

    model_config = {"from_attributes": True}


class LessonAttachCreate(BaseModel):
    lesson_id: UUID
    order: int = 0


class AttachedLessonRead(LessonRead):
    """A Lesson as it appears within one specific section."""

    order: int

    @classmethod
    def from_attachment(cls, link: SectionLesson) -> "AttachedLessonRead":
        return cls(
            id=link.lesson.id,
            instructor_id=link.lesson.instructor_id,
            title=link.lesson.title,
            type=link.lesson.type,
            video_url=link.lesson.video_url,
            video_provider=link.lesson.video_provider,
            body_content=link.lesson.body_content,
            duration_seconds=link.lesson.duration_seconds,
            is_preview=link.lesson.is_preview,
            youtube_url=link.lesson.youtube_url,
            key=link.lesson.key,
            order=link.order,
        )


# --- Section ---


class SectionCreate(BaseModel):
    title: str
    order: int = 0


class SectionUpdate(BaseModel):
    title: str | None = None
    order: int | None = None


class SectionRead(BaseModel):
    id: UUID
    course_id: UUID
    title: str
    order: int

    model_config = {"from_attributes": True}


class SectionDetailRead(SectionRead):
    lessons: list[AttachedLessonRead] = []
    quizzes: list[AttachedQuizRead] = []

    @classmethod
    def from_section(cls, section: Section) -> "SectionDetailRead":
        return cls(
            id=section.id,
            course_id=section.course_id,
            title=section.title,
            order=section.order,
            lessons=[AttachedLessonRead.from_attachment(link) for link in section.lesson_links],
            quizzes=[AttachedQuizRead.from_attachment(link) for link in section.quiz_links],
        )


# --- Course ---


class CourseCreate(BaseModel):
    title: str
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    price: Decimal = Decimal("0")
    currency: str = "INR"
    instructor_id: UUID | None = None  # only honored if caller is ADMIN
    category_id: UUID | None = None
    tag_names: list[str] = []
    tool_names: list[str] = []
    cert_names: list[str] = []
    included_in_subscription: bool = True
    certificate_enabled: bool = True
    highlights: list[str] = []
    includes: list[str] = []
    who_this_is_for: list[str] = []
    prerequisites: list[str] = []
    learning_outcomes: list[str] = []


class CourseUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    price: Decimal | None = None
    currency: str | None = None
    status: CourseStatus | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None
    tool_names: list[str] | None = None
    cert_names: list[str] | None = None
    included_in_subscription: bool | None = None
    certificate_enabled: bool | None = None
    highlights: list[str] | None = None
    includes: list[str] | None = None
    who_this_is_for: list[str] | None = None
    prerequisites: list[str] | None = None
    learning_outcomes: list[str] | None = None
    seo_title: str | None = Field(default=None, max_length=255)
    seo_description: str | None = Field(default=None, max_length=500)


class CourseRead(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    price: Decimal
    currency: str
    status: CourseStatus
    instructor_id: UUID
    category: CategoryRead | None
    tags: list[TagRead]
    tools: list[ToolRead] = tools_field()
    certs: list[ToolRead] = certs_field()
    included_in_subscription: bool
    certificate_enabled: bool
    highlights: list[str]
    includes: list[str] = []
    who_this_is_for: list[str]
    prerequisites: list[str]
    learning_outcomes: list[str]
    seo_title: str | None = None
    seo_description: str | None = None
    # When the course row itself (details/pricing/SEO/status) was last saved
    # -- shown as "last saved" in the course editor's save bar.
    updated_at: datetime | None = None

    model_config = {"from_attributes": True, "populate_by_name": True}


class CourseDetailRead(CourseRead):
    sections: list[SectionDetailRead] = []
    labs: list[AttachedLabRead] = []
    reference_documents: list[AttachedReferenceDocRead] = []

    @classmethod
    def from_course(cls, course: Course) -> "CourseDetailRead":
        return cls(
            id=course.id,
            title=course.title,
            slug=course.slug,
            description=course.description,
            thumbnail_url=course.thumbnail_url,
            price=course.price,
            currency=course.currency,
            status=course.status,
            instructor_id=course.instructor_id,
            category=CategoryRead.model_validate(course.category) if course.category else None,
            tags=[TagRead.model_validate(tag) for tag in course.tags],
            tools=[ToolRead.model_validate(t) for t in course.tool_items],
            certs=[ToolRead.model_validate(t) for t in course.cert_items],
            included_in_subscription=course.included_in_subscription,
            certificate_enabled=course.certificate_enabled,
            highlights=course.highlights,
            includes=course.includes or [],
            who_this_is_for=course.who_this_is_for,
            prerequisites=course.prerequisites,
            learning_outcomes=course.learning_outcomes,
            seo_title=course.seo_title,
            seo_description=course.seo_description,
            updated_at=course.updated_at,
            sections=[SectionDetailRead.from_section(section) for section in course.sections],
            labs=[AttachedLabRead.from_attachment(a) for a in course.lab_attachments],
            reference_documents=[
                AttachedReferenceDocRead.from_attachment(a) for a in course.reference_doc_attachments
            ],
        )


# --- Public catalog (unauthenticated-safe) ---


def _learner_video_url(lesson: Lesson) -> str | None:
    """Videos in our own Blob container (course studio renders) need a
    short-lived read link to play; YouTube/Vimeo URLs pass through."""
    if lesson.video_provider == VideoProvider.S3:
        return playable_video_url(lesson.video_url)
    return lesson.video_url


def _learner_captions_url(lesson: Lesson) -> str | None:
    if lesson.video_provider == VideoProvider.S3:
        return playable_captions_url(lesson.video_url)
    return None


def _learner_chapters_url(lesson: Lesson) -> str | None:
    if lesson.video_provider == VideoProvider.S3:
        return playable_chapters_url(lesson.video_url)
    return None


def _learner_video_tracks(lesson: Lesson) -> list[VideoTrackRead]:
    return learner_video_tracks(lesson.video_provider == VideoProvider.S3, lesson.video_url, lesson.video_tracks)


class LessonPublicRead(BaseModel):
    """Omits video_url/body_content unless the lesson is a free preview."""

    id: UUID
    title: str
    order: int
    type: LessonType
    is_preview: bool
    duration_seconds: int | None
    completed: bool = False
    bookmarked: bool = False
    video_url: str | None = None
    # WebVTT captions for videos rendered by the course studio (read link).
    captions_url: str | None = None
    # WebVTT chapters next to our own Blob videos (read link; may 404, the player then hides chapters).
    chapters_url: str | None = None
    # Other languages of the same video (Hindi); empty for most lessons.
    video_tracks: list[VideoTrackRead] = []
    body_content: str | None = None
    youtube_url: str | None = None
    resources: list[LessonResourcePublicRead] = []

    @classmethod
    def from_attachment(
        cls, link: SectionLesson, completed_lesson_ids: set[UUID] | None = None
    ) -> "LessonPublicRead":
        lesson = link.lesson
        return cls(
            id=lesson.id,
            title=lesson.title,
            order=link.order,
            type=lesson.type,
            is_preview=lesson.is_preview,
            duration_seconds=lesson.duration_seconds,
            completed=lesson.id in completed_lesson_ids if completed_lesson_ids else False,
            video_url=_learner_video_url(lesson) if lesson.is_preview else None,
            captions_url=_learner_captions_url(lesson) if lesson.is_preview else None,
            chapters_url=_learner_chapters_url(lesson) if lesson.is_preview else None,
            video_tracks=_learner_video_tracks(lesson) if lesson.is_preview else [],
            body_content=lesson.body_content if lesson.is_preview else None,
            youtube_url=lesson.youtube_url if lesson.is_preview else None,
        )

    @classmethod
    def from_lesson(
        cls, lesson: Lesson, order: int = 0, completed: bool = False, bookmarked: bool = False
    ) -> "LessonPublicRead":
        """Used where no attachment row is in hand (e.g. get_lesson_content).

        Unlike from_attachment, callers only reach this after get_lesson_content
        has already confirmed the lesson is a preview or the user is authorized
        (enrolled/admin/instructor/subscribed) -- so content (and resources)
        are never gated here. lesson.resources must be eager-loaded already.
        """
        return cls(
            id=lesson.id,
            title=lesson.title,
            order=order,
            type=lesson.type,
            is_preview=lesson.is_preview,
            duration_seconds=lesson.duration_seconds,
            completed=completed,
            bookmarked=bookmarked,
            resources=[
                LessonResourcePublicRead.from_resource(r) for r in sorted(lesson.resources, key=lambda r: r.order)
            ],
            video_url=_learner_video_url(lesson),
            captions_url=_learner_captions_url(lesson),
            chapters_url=_learner_chapters_url(lesson),
            video_tracks=_learner_video_tracks(lesson),
            body_content=lesson.body_content,
            youtube_url=lesson.youtube_url,
        )


class SectionPublicRead(BaseModel):
    id: UUID
    title: str
    order: int
    lessons: list[LessonPublicRead] = []
    quizzes: list[QuizSummaryPublicRead] = []

    @classmethod
    def from_section(
        cls,
        section: Section,
        completed_lesson_ids: set[UUID] | None = None,
        passed_quiz_ids: set[UUID] | None = None,
    ) -> "SectionPublicRead":
        passed = passed_quiz_ids or set()
        return cls(
            id=section.id,
            title=section.title,
            order=section.order,
            lessons=[
                LessonPublicRead.from_attachment(link, completed_lesson_ids) for link in section.lesson_links
            ],
            quizzes=[
                QuizSummaryPublicRead.from_attachment(link, link.quiz_id in passed) for link in section.quiz_links
            ],
        )


class CourseCatalogItem(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    price: Decimal
    currency: str
    instructor_id: UUID
    # Always the brand ("WebMagic Informatica team"), see from_course().
    instructor_name: str
    # Byline name; the same brand name (kept for older clients).
    instructor_display_name: str | None = None
    category: CategoryRead | None
    tags: list[TagRead]
    tools: list[ToolRead] = tools_field()
    certs: list[ToolRead] = certs_field()
    included_in_subscription: bool
    lesson_count: int
    total_duration_seconds: int
    average_rating: float | None
    rating_count: int
    # Only populated where the caller knows the current user (e.g. the
    # learning-path catalog detail); None means "not computed for this
    # request", not "zero completed".
    completed_lesson_count: int | None = None
    # P10-25: labs and passed quizzes count toward progress too (services/course_progress.py); None as above.
    completed_lab_count: int | None = None
    completed_quiz_count: int | None = None
    coming_soon: bool = False
    # Students actively enrolled (filled in by the catalog endpoints).
    enrollment_count: int = 0
    # Labs attached to the course, and how many of those are in-browser
    # practice labs (Lab.simulator set): "Includes 3 practice labs".
    lab_count: int = 0
    practice_lab_count: int = 0
    # Distinct section quizzes (P10-26: "12 lessons · 5 labs · 3 quizzes").
    quiz_count: int = 0

    model_config = {"populate_by_name": True}

    @classmethod
    def from_course(
        cls,
        course: Course,
        average_rating: float | None = None,
        rating_count: int = 0,
        completed: ItemCounts | None = None,
    ) -> "CourseCatalogItem":
        lessons = [link.lesson for section in course.sections for link in section.lesson_links]
        quizzes = [link.quiz for section in course.sections for link in section.quiz_links]
        labs = [attachment.lab for attachment in course.lab_attachments]
        unique_labs = {lab.id: lab for lab in labs}
        return cls(
            quiz_count=len({quiz.id for quiz in quizzes}),
            completed_lesson_count=completed.lessons if completed else None,
            completed_lab_count=completed.labs if completed else None,
            completed_quiz_count=completed.quizzes if completed else None,
            lab_count=len(unique_labs),
            practice_lab_count=sum(1 for lab in unique_labs.values() if lab.simulator),
            id=course.id,
            title=course.title,
            slug=course.slug,
            description=course.description,
            thumbnail_url=course.thumbnail_url,
            price=course.price,
            currency=course.currency,
            instructor_id=course.instructor_id,
            # Owner decision (29 Nov, P5-03): learners see the brand, never
            # the owning account's personal name ("Admin" or a real name).
            instructor_name=BRAND_INSTRUCTOR_NAME,
            instructor_display_name=BRAND_INSTRUCTOR_NAME,
            category=CategoryRead.model_validate(course.category) if course.category else None,
            tags=[TagRead.model_validate(tag) for tag in course.tags],
            tools=[ToolRead.model_validate(t) for t in course.tool_items],
            certs=[ToolRead.model_validate(t) for t in course.cert_items],
            included_in_subscription=course.included_in_subscription,
            # Distinct ids: one lesson can be linked into two sections of the
            # same course, and progress counts it once.
            lesson_count=len({lesson.id for lesson in lessons}),
            total_duration_seconds=(
                sum(lesson.duration_seconds or 0 for lesson in lessons)
                + sum(quiz.duration_seconds or 0 for quiz in quizzes)
                + sum(lab.duration_seconds or 0 for lab in labs)
            ),
            average_rating=average_rating,
            rating_count=rating_count,
            coming_soon=course.status == CourseStatus.COMING_SOON,
        )


class CourseCatalogListResponse(BaseModel):
    items: list[CourseCatalogItem]
    total: int
    page: int
    page_size: int
    # Published courses with at least one in-browser practice lab, so the
    # catalog only offers the "Practice labs" filter when it finds something.
    practice_lab_course_count: int = 0


class CourseCatalogDetail(CourseCatalogItem):
    sections: list[SectionPublicRead] = []
    labs: list[LabPublicRead] = []
    reference_documents: list[ReferenceDocumentPublicRead] = []
    highlights: list[str] = []
    includes: list[str] = []
    who_this_is_for: list[str] = []
    prerequisites: list[str] = []
    learning_outcomes: list[str] = []
    seo_title: str | None = None
    seo_description: str | None = None

    @classmethod
    def from_course(
        cls,
        course: Course,
        average_rating: float | None = None,
        rating_count: int = 0,
        done: CompletedIds | None = None,
    ) -> "CourseCatalogDetail":
        completed = (
            ItemCounts(lessons=len(done.lessons), labs=len(done.labs), quizzes=len(done.quizzes)) if done else None
        )
        base = CourseCatalogItem.from_course(course, average_rating, rating_count, completed)
        sections = [
            SectionPublicRead.from_section(
                section, done.lessons if done else None, done.quizzes if done else None
            )
            for section in course.sections
        ]
        labs = [
            LabPublicRead.from_attachment(a, bool(done) and a.lab_id in done.labs) for a in course.lab_attachments
        ]
        if base.coming_soon:
            # A planned course shows its outline (titles only) so people can
            # see what they're signing up for, but nothing is previewable
            # until it's published.
            for section in sections:
                for lesson in section.lessons:
                    lesson.is_preview = False
                    lesson.video_url = None
                    lesson.body_content = None
                for quiz in section.quizzes:
                    quiz.is_preview = False
            for lab in labs:
                lab.is_preview = False
        return cls(
            **base.model_dump(),
            highlights=course.highlights,
            includes=course.includes or [],
            who_this_is_for=course.who_this_is_for,
            prerequisites=course.prerequisites,
            learning_outcomes=course.learning_outcomes,
            seo_title=course.seo_title,
            seo_description=course.seo_description,
            sections=sections,
            labs=labs,
            reference_documents=[
                ReferenceDocumentPublicRead.from_attachment(a) for a in course.reference_doc_attachments
            ],
        )
