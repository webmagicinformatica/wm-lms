from decimal import Decimal
from typing import Literal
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


class JobRole(BaseModel):
    """A job a path or certification prepares you for (PATH-08), shown on the public page."""

    title: str = Field(max_length=80)
    summary: str = Field(default="", max_length=200)
    experience: str = Field(default="", max_length=40)


MAX_JOB_ROLES = 6
MAX_JOB_KEYWORDS = 12


def _clean_job_roles(value: list[JobRole] | None) -> list[JobRole] | None:
    if value is None:
        return None
    roles = [
        JobRole(title=r.title.strip(), summary=r.summary.strip(), experience=r.experience.strip())
        for r in value
        if r.title.strip()
    ]
    if len(roles) > MAX_JOB_ROLES:
        raise ValueError(f"At most {MAX_JOB_ROLES} job roles")
    return roles


def _clean_job_keywords(value: list[str] | None) -> list[str] | None:
    if value is None:
        return None
    out: list[str] = []
    for raw in value:
        key = " ".join((raw or "").split()).lower()
        if not key:
            continue
        if len(key) > 40:
            raise ValueError("Each job keyword must be at most 40 characters")
        if key not in out:
            out.append(key)
    if len(out) > MAX_JOB_KEYWORDS:
        raise ValueError(f"At most {MAX_JOB_KEYWORDS} job keywords")
    return out


class JobFields(BaseModel):
    """job_roles / job_keywords on create and update (None = leave as is)."""

    job_roles: list[JobRole] | None = None
    job_keywords: list[str] | None = None

    @field_validator("job_roles")
    @classmethod
    def _check_roles(cls, value: list[JobRole] | None) -> list[JobRole] | None:
        return _clean_job_roles(value)

    @field_validator("job_keywords")
    @classmethod
    def _check_keywords(cls, value: list[str] | None) -> list[str] | None:
        return _clean_job_keywords(value)


class LearningPathCreate(JobFields):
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


class LearningPathUpdate(JobFields):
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
    # The whole path in one payment (INR); null = not sold as a whole. Career tracks only.
    price: Decimal | None = Field(default=None, ge=1, le=99999999, max_digits=10, decimal_places=2)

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
    job_roles: list[JobRole] = []
    job_keywords: list[str] = []
    price: Decimal | None = None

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
    # Price of the whole path in INR while it is sold in one payment.
    price: Decimal | None = None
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


class PathOfferRead(BaseModel):
    """The whole path in one payment, for whoever is asking (services/path_purchase.py)."""

    state: Literal["buy", "claim", "owned"]
    price: Decimal
    # Already paid for courses on this path; comes off the price.
    credit: Decimal
    payable: Decimal
    currency: str
    # Open courses bought one at a time: all of them, and the ones not owned yet.
    courses_total: Decimal
    remaining_total: Decimal
    open_count: int
    coming_soon_count: int
    owned_count: int


class PathOrderCreate(BaseModel):
    # The amount the button showed: checkout refuses if it has changed since.
    expected_amount: Decimal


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
    # null = not sold as a whole.
    offer: PathOfferRead | None = None

    model_config = {"from_attributes": True, "populate_by_name": True}


class CourseTopicPath(BaseModel):
    """GET /api/catalog/courses/{slug}/topic-path (SEO-10): the course's topic
    learning path and its first course, for "New to <topic>? Start with ..."."""

    path_title: str
    path_slug: str
    course_count: int
    leader_title: str
    leader_slug: str
    is_leader: bool
