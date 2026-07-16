from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.google_calendar import GoogleCalendarSyncStatus


class GoogleCalendarStatusRead(BaseModel):
    connected: bool
    connected_email: str
    is_active: bool
    cc_email: str | None = None
    instructor_event_title: str = "1:1 session with {{instructor_name}}"
    advisor_event_title: str = "Advisor call with {{name}}"
    updated_at: datetime | None = None

    model_config = {"from_attributes": True}


class GoogleCalendarAuthorizeUrlRead(BaseModel):
    url: str


class GoogleCalendarSettingsUpdate(BaseModel):
    is_active: bool
    cc_email: str | None = None
    instructor_event_title: str = "1:1 session with {{instructor_name}}"
    advisor_event_title: str = "Advisor call with {{name}}"


class GoogleCalendarSyncLogRead(BaseModel):
    id: UUID
    source: str
    summary: str
    attendees: str
    status: GoogleCalendarSyncStatus
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class GoogleCalendarSyncLogPage(BaseModel):
    items: list[GoogleCalendarSyncLogRead]
    total: int
    page: int
    page_size: int
