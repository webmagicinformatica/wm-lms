import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class ReviewRead(BaseModel):
    author_name: str | None
    author_title: str | None
    author_company: str | None
    profile_photo_url: str | None
    rating: float | None
    text: str | None
    relative_time_description: str | None

    model_config = {"from_attributes": True}


class ReviewListRead(BaseModel):
    items: list[ReviewRead]
    profile_url: str | None


class GoogleReviewsStatusRead(BaseModel):
    configured: bool
    place_id: str | None
    profile_url: str | None
    review_count: int
    last_synced_at: datetime | None


class AdminReviewRead(BaseModel):
    id: uuid.UUID
    author_name: str | None
    author_title: str | None
    author_company: str | None
    profile_photo_url: str | None
    rating: float | None
    text: str | None
    relative_time_description: str | None
    source: str

    model_config = {"from_attributes": True}


class ReviewCreate(BaseModel):
    author_name: str
    author_title: str | None = None
    author_company: str | None = None
    rating: float = Field(ge=1, le=5)
    text: str | None = None
    relative_time_description: str | None = None
    profile_photo_url: str | None = None
