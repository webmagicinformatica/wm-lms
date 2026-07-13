from uuid import UUID

from pydantic import BaseModel

from app.models.learning_path import LearningPathKind, LearningPathStatus
from app.schemas.course import CourseCatalogItem, CourseRead
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead, certs_field, tools_field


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

    model_config = {"from_attributes": True, "populate_by_name": True}


class LearningPathItemAdd(BaseModel):
    course_id: UUID
    order: int = 0


class LearningPathItemRead(BaseModel):
    id: UUID
    course_id: UUID
    order: int
    course: CourseRead

    model_config = {"from_attributes": True}


class LearningPathDetailRead(LearningPathRead):
    items: list[LearningPathItemRead] = []


# --- Public catalog (unauthenticated-safe) ---


class LearningPathCatalogItem(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    kind: LearningPathKind
    course_count: int
    category: CategoryRead | None = None
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []

    model_config = {"from_attributes": True, "populate_by_name": True}


class LearningPathCatalogDetail(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    kind: LearningPathKind
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []
    courses: list[CourseCatalogItem] = []

    model_config = {"from_attributes": True, "populate_by_name": True}
