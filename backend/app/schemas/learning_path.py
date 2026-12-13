from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.core.rich_text import clean_rich_html
from app.models.learning_path import LearningPathKind, LearningPathStatus
from app.schemas.course import CourseCatalogItem, CourseRead
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead, certs_field, tools_field


class LearningPathFaq(BaseModel):
    question: str = Field(max_length=500)
    answer: str = Field(max_length=5000)


def _clean_lines(value: list[str] | None) -> list[str] | None:
    if value is None:
        return None
    return [line.strip() for line in value if line and line.strip()]


def _clean_faqs(value: list[LearningPathFaq] | None) -> list[LearningPathFaq] | None:
    if value is None:
        return None
    return [
        LearningPathFaq(question=f.question.strip(), answer=f.answer.strip())
        for f in value
        if f.question.strip() and f.answer.strip()
    ]


class LearningPathCreate(BaseModel):
    title: str
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    kind: LearningPathKind = LearningPathKind.TECHNOLOGY
    category_id: UUID | None = None
    tag_names: list[str] = []
    tool_names: list[str] = []
    cert_names: list[str] = []

    @field_validator("description")
    @classmethod
    def _safe_description(cls, value: str | None) -> str | None:
        return clean_rich_html(value)


class LearningPathUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    status: LearningPathStatus | None = None
    kind: LearningPathKind | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None
    tool_names: list[str] | None = None
    cert_names: list[str] | None = None
    outcomes: list[str] | None = None
    audience: str | None = None
    prerequisites: str | None = None
    faqs: list[LearningPathFaq] | None = None

    @field_validator("description")
    @classmethod
    def _safe_description(cls, value: str | None) -> str | None:
        return clean_rich_html(value)

    @field_validator("outcomes")
    @classmethod
    def _strip_outcomes(cls, value: list[str] | None) -> list[str] | None:
        return _clean_lines(value)

    @field_validator("faqs")
    @classmethod
    def _strip_faqs(cls, value: list[LearningPathFaq] | None) -> list[LearningPathFaq] | None:
        return _clean_faqs(value)

    @field_validator("audience", "prerequisites")
    @classmethod
    def _blank_to_none(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None


class LearningPathRead(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    status: LearningPathStatus
    kind: LearningPathKind
    category: CategoryRead | None
    tags: list[TagRead]
    tools: list[ToolRead] = tools_field()
    certs: list[ToolRead] = certs_field()
    outcomes: list[str] = []
    audience: str | None = None
    prerequisites: str | None = None
    faqs: list[LearningPathFaq] = []

    model_config = {"from_attributes": True, "populate_by_name": True}


class LearningPathItemAdd(BaseModel):
    course_id: UUID
    order: int = 0
    stage: str | None = Field(default=None, max_length=120)


class LearningPathItemUpdate(BaseModel):
    stage: str | None = Field(default=None, max_length=120)


class LearningPathItemRead(BaseModel):
    id: UUID
    course_id: UUID
    order: int
    stage: str | None = None
    course: CourseRead

    model_config = {"from_attributes": True}


class LearningPathDetailRead(LearningPathRead):
    items: list[LearningPathItemRead] = []


# --- Public catalog (unauthenticated-safe) ---


class LearningPathCatalogItem(BaseModel):
    id: UUID
    title: str
    slug: str
    # Distinct students enrolled in any of its courses.
    learner_count: int = 0
    description: str | None
    thumbnail_url: str | None
    kind: LearningPathKind
    course_count: int
    category: CategoryRead | None = None
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []

    model_config = {"from_attributes": True, "populate_by_name": True}


class LearningPathCourseCatalogItem(CourseCatalogItem):
    """A course as listed on a learning path page, with the bits the
    roadmap and "This path includes" box need."""

    stage: str | None = None
    quiz_count: int = 0
    lab_count: int = 0
    certificate_enabled: bool = False
    # First free-preview lesson (section/lesson order), for "Watch first
    # lesson". Null for coming-soon courses and courses without a preview.
    preview_lesson_id: UUID | None = None


class LearningPathMilestonePublic(BaseModel):
    id: UUID
    title: str
    description: str | None = None
    icon_url: str | None = None
    points: int = 0


class LearningPathCatalogDetail(BaseModel):
    id: UUID
    title: str
    slug: str
    # Distinct students enrolled in any of its courses.
    learner_count: int = 0
    description: str | None
    thumbnail_url: str | None
    kind: LearningPathKind
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []
    courses: list[LearningPathCourseCatalogItem] = []
    outcomes: list[str] = []
    audience: str | None = None
    prerequisites: str | None = None
    faqs: list[LearningPathFaq] = []
    # Milestones a learner earns on this path (LEARNING_PATH_COMPLETED for
    # this path or any path), shown on the visitor teaser.
    milestones: list[LearningPathMilestonePublic] = []

    model_config = {"from_attributes": True, "populate_by_name": True}
