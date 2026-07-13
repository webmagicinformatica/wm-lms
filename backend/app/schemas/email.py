from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr

from app.models.email import EmailLogStatus, SmtpEncryption, SmtpProvider


class SmtpSettingsRead(BaseModel):
    provider: SmtpProvider
    host: str
    port: int
    username: str
    has_password: bool
    encryption: SmtpEncryption
    from_email: str
    from_name: str
    notify_email: str
    is_active: bool
    updated_at: datetime

    model_config = {"from_attributes": True}


class SmtpSettingsUpdate(BaseModel):
    provider: SmtpProvider | None = None
    host: str | None = None
    port: int | None = None
    username: str | None = None
    # Only re-encrypted and stored when provided (non-empty) -- omitting it
    # (or sending "") keeps whatever password is already on file, since the
    # read side never echoes it back for the form to round-trip.
    password: str | None = None
    encryption: SmtpEncryption | None = None
    from_email: str | None = None
    from_name: str | None = None
    notify_email: str | None = None
    is_active: bool | None = None


class SmtpTestRequest(BaseModel):
    to_email: EmailStr


class EmailTriggerRead(BaseModel):
    id: UUID
    key: str
    label: str
    description: str
    is_enabled: bool
    subject: str
    body_html: str
    updated_at: datetime

    model_config = {"from_attributes": True}


class EmailTriggerUpdate(BaseModel):
    is_enabled: bool | None = None
    subject: str | None = None
    body_html: str | None = None


class EmailTriggerTestRequest(BaseModel):
    to_email: EmailStr


class EmailLogRead(BaseModel):
    id: UUID
    trigger_key: str
    recipient: str
    subject: str
    status: EmailLogStatus
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
