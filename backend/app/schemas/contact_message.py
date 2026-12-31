from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class ContactMessageCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    message: str = Field(min_length=1, max_length=5000)
    # CF-01: the Turnstile widget's token, and a hidden "website" field people never see.
    # Bots that fill every field fill this one too.
    captcha_token: str | None = Field(default=None, max_length=4096)
    website: str | None = Field(default=None, max_length=500)


class ContactMessageRead(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    message: str
    created_at: datetime

    model_config = {"from_attributes": True}
