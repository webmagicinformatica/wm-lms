from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr


class NewsletterSubscribeCreate(BaseModel):
    email: EmailStr


class NewsletterSubscriberRead(BaseModel):
    id: UUID
    email: str
    subscribed_at: datetime

    model_config = {"from_attributes": True}
