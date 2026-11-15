from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, field_validator

from app.models.event import EventType
from app.schemas.pagination import Page
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead, certs_field, tools_field
from app.schemas.user import _validate_phone_number


class EventCreate(BaseModel):
    type: EventType
    title: str
    description: str | None = None
    course_id: UUID | None = None
    classroom_id: UUID | None = None
    starts_at: datetime
    ends_at: datetime | None = None
    meeting_url: str | None = None
    is_public: bool = True
    category_id: UUID | None = None
    tag_names: list[str] = []
    tool_names: list[str] = []
    cert_names: list[str] = []


class EventUpdate(BaseModel):
    type: EventType | None = None
    title: str | None = None
    description: str | None = None
    course_id: UUID | None = None
    classroom_id: UUID | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    meeting_url: str | None = None
    is_public: bool | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None
    tool_names: list[str] | None = None
    cert_names: list[str] | None = None


class ClassroomSummary(BaseModel):
    id: UUID
    title: str
    slug: str

    model_config = {"from_attributes": True}


class EventRead(BaseModel):
    id: UUID
    type: EventType
    title: str
    description: str | None
    course_id: UUID | None
    classroom_id: UUID | None
    starts_at: datetime
    ends_at: datetime | None
    meeting_url: str | None
    is_public: bool
    category: CategoryRead | None
    tags: list[TagRead]
    tools: list[ToolRead] = tools_field()
    certs: list[ToolRead] = certs_field()
    classroom: ClassroomSummary | None = None

    model_config = {"from_attributes": True, "populate_by_name": True}


class EventRegistrationCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return _validate_phone_number(value)


class EventRegistrationRead(BaseModel):
    id: UUID
    event_id: UUID
    user_id: UUID | None
    name: str
    email: EmailStr
    phone: str | None
    attended: bool | None

    model_config = {"from_attributes": True}


class EventAdminPage(Page[EventRead]):
    """Admin events table page; registration_counts is keyed by event id
    for the events on this page."""

    registration_counts: dict[UUID, int]
