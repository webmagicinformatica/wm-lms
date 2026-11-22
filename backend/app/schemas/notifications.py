from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.notifications import NotificationKind


class PushKeys(BaseModel):
    p256dh: str = Field(min_length=10, max_length=255)
    auth: str = Field(min_length=4, max_length=255)


class PushSubscribeRequest(BaseModel):
    endpoint: str = Field(min_length=10, max_length=2048)
    keys: PushKeys
    user_agent: str | None = Field(default=None, max_length=512)

    @field_validator("endpoint")
    @classmethod
    def https_only(cls, value: str) -> str:
        if not value.startswith("https://"):
            raise ValueError("Push endpoint must be an https URL")
        return value


class PushUnsubscribeRequest(BaseModel):
    endpoint: str = Field(min_length=10, max_length=2048)


class PushPublicKey(BaseModel):
    public_key: str


class NotificationSettingsRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    new_course_enabled: bool
    new_course_title: str
    new_course_body: str
    inactivity_enabled: bool
    inactivity_days: int
    inactivity_max_reminders: int
    inactivity_email_fallback: bool
    inactivity_title: str
    inactivity_body: str
    inactivity_last_run_at: datetime | None
    daily_report_enabled: bool = True
    daily_report_last_sent_on: date | None = None


class NotificationSettingsUpdate(BaseModel):
    new_course_enabled: bool
    new_course_title: str = Field(min_length=1, max_length=120)
    new_course_body: str = Field(min_length=1, max_length=300)
    inactivity_enabled: bool
    inactivity_days: int = Field(ge=1, le=90)
    inactivity_max_reminders: int = Field(ge=1, le=12)
    inactivity_email_fallback: bool
    inactivity_title: str = Field(min_length=1, max_length=120)
    inactivity_body: str = Field(min_length=1, max_length=300)
    daily_report_enabled: bool = True


class NotificationStats(BaseModel):
    devices: int
    devices_signed_in: int
    devices_visitors: int
    students_inactive_now: int


class NotificationOverview(BaseModel):
    settings: NotificationSettingsRead
    stats: NotificationStats


class BroadcastRequest(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    body: str = Field(min_length=1, max_length=300)
    url: str = Field(min_length=1, max_length=1024)

    @field_validator("url")
    @classmethod
    def site_path_or_https(cls, value: str) -> str:
        if not (value.startswith("/") or value.startswith("https://")):
            raise ValueError("Link must be a site path like /courses or an https URL")
        return value


class NotificationLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    kind: NotificationKind
    title: str
    body: str
    url: str | None
    push_sent: int
    push_failed: int
    emails_queued: int
    created_at: datetime


class SubscriberRead(BaseModel):
    """One subscribed browser/device, for Admin > Notifications."""

    id: UUID
    name: str | None
    email: str | None
    role: str | None
    device: str
    push_service: str
    created_at: datetime
    last_success_at: datetime | None
    failure_count: int


class ReminderRow(BaseModel):
    """One come-back reminder, for Admin > Notifications."""

    id: UUID
    name: str
    email: str
    course_title: str | None
    channel: str
    sent_at: datetime
    clicked_at: datetime | None
    returned_at: datetime | None


class ReminderReport(BaseModel):
    days: int
    reminded: int
    by_push: int
    by_email: int
    clicked: int
    came_back: int
    # Students enrolled in a published course and away inactivity_days+:
    away_now: int
    # ...of whom: due a reminder at the next run / already had the maximum.
    due_next_run: int
    maxed_out: int
    items: list[ReminderRow]
