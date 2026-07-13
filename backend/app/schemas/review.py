from pydantic import BaseModel


class ReviewRead(BaseModel):
    author_name: str | None
    profile_photo_url: str | None
    rating: float | None
    text: str | None
    relative_time_description: str | None

    model_config = {"from_attributes": True}


class ReviewListRead(BaseModel):
    items: list[ReviewRead]
    profile_url: str | None
