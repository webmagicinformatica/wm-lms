from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.core.rich_text import clean_rich_html
from app.models.certification import CertificationStatus
from app.models.learning_path import LearningPathKind
from app.schemas.course import CourseRead
from app.schemas.learning_path import (
    JobFields,
    JobRole,
    LearningPathCourseCatalogItem,
    LearningPathFaq,
    _clean_faqs,
    _clean_lines,
)
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead, certs_field, tools_field


class ExamDomain(BaseModel):
    """One exam section from the official guide, with its weight and the
    track course that covers it (optional)."""

    name: str = Field(max_length=300)
    weight_percent: int | None = Field(default=None, ge=0, le=100)
    course_id: UUID | None = None


def _clean_domains(value: list[ExamDomain] | None) -> list[ExamDomain] | None:
    if value is None:
        return None
    return [d.model_copy(update={"name": d.name.strip()}) for d in value if d.name.strip()]


class CertificationPageContent(JobFields):
    """Admin-editable public page fields (PATCH-able individually)."""

    exam_duration: str | None = Field(default=None, max_length=100)
    exam_questions: str | None = Field(default=None, max_length=150)
    exam_fee: str | None = Field(default=None, max_length=100)
    exam_delivery: str | None = Field(default=None, max_length=150)
    official_url: str | None = Field(default=None, max_length=1024)
    facts_checked_on: date | None = None
    practice_target_percent: int | None = Field(default=None, ge=1, le=100)
    no_coding: bool | None = None
    exam_domains: list[ExamDomain] | None = None
    readiness_items: list[str] | None = None
    readiness_threshold: int | None = Field(default=None, ge=1)
    faqs: list[LearningPathFaq] | None = None

    @field_validator("exam_duration", "exam_questions", "exam_fee", "exam_delivery", "official_url")
    @classmethod
    def _blank_to_none(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None

    @field_validator("official_url")
    @classmethod
    def _http_only(cls, value: str | None) -> str | None:
        if value and not value.lower().startswith(("https://", "http://")):
            raise ValueError("Official exam guide link must start with https://")
        return value

    @field_validator("readiness_items")
    @classmethod
    def _strip_items(cls, value: list[str] | None) -> list[str] | None:
        return _clean_lines(value)

    @field_validator("faqs")
    @classmethod
    def _strip_faqs(cls, value: list[LearningPathFaq] | None) -> list[LearningPathFaq] | None:
        return _clean_faqs(value)

    @field_validator("exam_domains")
    @classmethod
    def _strip_domains(cls, value: list[ExamDomain] | None) -> list[ExamDomain] | None:
        return _clean_domains(value)


class CertificationCreate(JobFields):
    title: str
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    category_id: UUID | None = None
    tag_names: list[str] = []
    tool_names: list[str] = []
    cert_names: list[str] = []

    @field_validator("description")
    @classmethod
    def _safe_description(cls, value: str | None) -> str | None:
        return clean_rich_html(value)


class CertificationUpdate(CertificationPageContent):
    title: str | None = None
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    status: CertificationStatus | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None
    tool_names: list[str] | None = None
    cert_names: list[str] | None = None

    @field_validator("description")
    @classmethod
    def _safe_description(cls, value: str | None) -> str | None:
        return clean_rich_html(value)


class CertificationRead(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    status: CertificationStatus
    category: CategoryRead | None
    tags: list[TagRead]
    tools: list[ToolRead] = tools_field()
    certs: list[ToolRead] = certs_field()
    exam_duration: str | None = None
    exam_questions: str | None = None
    exam_fee: str | None = None
    exam_delivery: str | None = None
    official_url: str | None = None
    facts_checked_on: date | None = None
    practice_target_percent: int | None = None
    no_coding: bool = False
    exam_domains: list[ExamDomain] = []
    readiness_items: list[str] = []
    readiness_threshold: int | None = None
    faqs: list[LearningPathFaq] = []
    job_roles: list[JobRole] = []
    job_keywords: list[str] = []

    model_config = {"from_attributes": True, "populate_by_name": True}


class CertificationItemAdd(BaseModel):
    course_id: UUID
    order: int = 0
    stage: str | None = Field(default=None, max_length=120)


class CertificationItemUpdate(BaseModel):
    stage: str | None = Field(default=None, max_length=120)


class CertificationItemRead(BaseModel):
    id: UUID
    course_id: UUID
    order: int
    stage: str | None = None
    course: CourseRead

    model_config = {"from_attributes": True}


class CertificationDetailRead(CertificationRead):
    items: list[CertificationItemRead] = []


# --- Public catalog (unauthenticated-safe) ---


class CertificationCatalogItem(BaseModel):
    id: UUID
    title: str
    slug: str
    # Distinct students enrolled in any of its courses.
    learner_count: int = 0
    description: str | None
    thumbnail_url: str | None
    course_count: int
    category: CategoryRead | None = None
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []

    model_config = {"from_attributes": True, "populate_by_name": True}


class CertificationCourseCatalogItem(LearningPathCourseCatalogItem):
    """A prep-plan course: the learning path course item plus how many quiz
    questions it has (for the "Practice quizzes · N questions" stat)."""

    question_count: int = 0


class CertificationDomainPublic(BaseModel):
    name: str
    weight_percent: int | None = None
    # The covering course, when it is one of this track's listed courses.
    course_title: str | None = None
    course_slug: str | None = None


class CertificationPathLink(BaseModel):
    """A published learning path that prepares for this track's
    certification (shares one of its CERT tools)."""

    id: UUID
    title: str
    slug: str
    kind: LearningPathKind
    certs: list[ToolRead] = []


class CertificationCatalogDetail(BaseModel):
    id: UUID
    title: str
    slug: str
    # Distinct students enrolled in any of its courses.
    learner_count: int = 0
    description: str | None
    thumbnail_url: str | None
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []
    courses: list[CertificationCourseCatalogItem] = []
    exam_duration: str | None = None
    exam_questions: str | None = None
    exam_fee: str | None = None
    exam_delivery: str | None = None
    official_url: str | None = None
    facts_checked_on: date | None = None
    practice_target_percent: int | None = None
    no_coding: bool = False
    exam_domains: list[CertificationDomainPublic] = []
    readiness_items: list[str] = []
    readiness_threshold: int | None = None
    faqs: list[LearningPathFaq] = []
    learning_paths: list[CertificationPathLink] = []

    model_config = {"from_attributes": True, "populate_by_name": True}
