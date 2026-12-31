from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class ContactMessageCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    message: str = Field(min_length=1, max_length=5000)
    # CF-01: the Turnstile widget's token, and a hidden trap field people never see.
    # Bots that fill every field fill this one too. Its name is one browser autofill
    # doesn't recognise, so a real person's saved details never land in it.
    captcha_token: str | None = Field(default=None, max_length=4096)
    leave_blank: str | None = Field(default=None, max_length=500)


class ContactMessageRead(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    message: str
    created_at: datetime

    model_config = {"from_attributes": True}
