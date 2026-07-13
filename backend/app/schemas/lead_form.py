from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.lead_form import LeadFieldType


class LeadFormFieldCreate(BaseModel):
    label: str
    field_key: str
    field_type: LeadFieldType
    required: bool = True
    order: int = 0
    options: list[str] | None = None


class LeadFormFieldRead(BaseModel):
    id: UUID
    label: str
    field_key: str
    field_type: LeadFieldType
    required: bool
    order: int
    options: list[str] | None

    model_config = {"from_attributes": True}


class LeadFormCreate(BaseModel):
    name: str
    fields: list[LeadFormFieldCreate] = []


class LeadFormUpdate(BaseModel):
    """Replaces the field list wholesale -- simplest correct approach given
    forms are expected to have a small, admin-curated number of fields."""

    name: str | None = None
    fields: list[LeadFormFieldCreate] | None = None


class LeadFormRead(BaseModel):
    id: UUID
    name: str
    created_at: datetime
    fields: list[LeadFormFieldRead] = []

    model_config = {"from_attributes": True}


class LeadFormPublicRead(BaseModel):
    """What the classroom page/download modal is allowed to see -- field
    definitions only, no admin metadata."""

    id: UUID
    name: str
    fields: list[LeadFormFieldRead] = []

    model_config = {"from_attributes": True}


class LeadSubmissionCreate(BaseModel):
    lead_form_id: UUID
    classroom_id: UUID | None = None
    data: dict[str, str]


class LeadSubmissionRead(BaseModel):
    id: UUID
    lead_form_id: UUID
    classroom_id: UUID | None
    data: dict[str, str]
    created_at: datetime

    model_config = {"from_attributes": True}


class LeadFormPage(BaseModel):
    items: list[LeadFormRead]
    total: int
    page: int
    page_size: int


class LeadSubmissionPage(BaseModel):
    items: list[LeadSubmissionRead]
    total: int
    page: int
    page_size: int
