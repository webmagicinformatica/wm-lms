from uuid import UUID

from pydantic import BaseModel

from app.models.certification import CertificationStatus
from app.schemas.course import CourseCatalogItem, CourseRead
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead, certs_field, tools_field


class CertificationCreate(BaseModel):
    title: str
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    category_id: UUID | None = None
    tag_names: list[str] = []
    tool_names: list[str] = []
    cert_names: list[str] = []


class CertificationUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    status: CertificationStatus | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None
    tool_names: list[str] | None = None
    cert_names: list[str] | None = None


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

    model_config = {"from_attributes": True, "populate_by_name": True}


class CertificationItemAdd(BaseModel):
    course_id: UUID
    order: int = 0


class CertificationItemRead(BaseModel):
    id: UUID
    course_id: UUID
    order: int
    course: CourseRead

    model_config = {"from_attributes": True}


class CertificationDetailRead(CertificationRead):
    items: list[CertificationItemRead] = []


# --- Public catalog (unauthenticated-safe) ---


class CertificationCatalogItem(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    course_count: int
    category: CategoryRead | None = None
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []

    model_config = {"from_attributes": True, "populate_by_name": True}


class CertificationCatalogDetail(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []
    courses: list[CourseCatalogItem] = []

    model_config = {"from_attributes": True, "populate_by_name": True}
