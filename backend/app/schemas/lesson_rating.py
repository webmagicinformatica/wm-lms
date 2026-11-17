from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class LessonRatingSubmit(BaseModel):
    rating: int = Field(ge=1, le=5)
    # Required in practice: the route rejects ratings without a real review
    # (app.services.review_quality) with a readable message.
    feedback: str | None = Field(default=None, max_length=2000)


class LessonRatingRead(BaseModel):
    id: UUID
    user_id: UUID
    lesson_id: UUID
    rating: int
    feedback: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LessonRatingSummary(BaseModel):
    """Aggregate for one lesson: average + count are public (shown to any
    visitor as social proof), `my_rating` is only ever populated for the
    requesting user themselves."""

    average: float | None
    count: int
    my_rating: LessonRatingRead | None = None
