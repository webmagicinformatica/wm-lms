from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class ContactMessageCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    message: str = Field(min_length=1, max_length=5000)


class ContactMessageRead(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    message: str
    created_at: datetime

    model_config = {"from_attributes": True}
