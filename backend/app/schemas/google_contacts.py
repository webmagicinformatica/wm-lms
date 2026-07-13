from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.google_contacts import GoogleContactSyncStatus


class GoogleContactsStatusRead(BaseModel):
    connected: bool
    connected_email: str
    is_active: bool
    updated_at: datetime | None = None

    model_config = {"from_attributes": True}


class GoogleContactsAuthorizeUrlRead(BaseModel):
    url: str


class GoogleContactsSettingsUpdate(BaseModel):
    is_active: bool


class GoogleContactSyncLogRead(BaseModel):
    id: UUID
    source: str
    name: str
    email: str | None
    phone: str | None
    status: GoogleContactSyncStatus
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class GoogleContactSyncLogPage(BaseModel):
    items: list[GoogleContactSyncLogRead]
    total: int
    page: int
    page_size: int
