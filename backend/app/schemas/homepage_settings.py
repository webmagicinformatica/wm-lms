from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.models.homepage_settings import (
    ALUMNI_LOGO_KEYS,
    BRAND_INSTRUCTOR_NAME,
    DEFAULT_ALUMNI_HEADING,
    DEFAULT_INSTRUCTOR_BIO,
    DEFAULT_LEARNER_COUNT,
    DEFAULT_RATING_COUNT,
    DEFAULT_RATING_SOURCE,
    DEFAULT_RATING_VALUE,
    DEFAULT_TESTIMONIALS_HEADING,
)


def _http_url_or_empty(value: str) -> str:
    value = value.strip()
    is_site_path = value.startswith("/") and not value.startswith("//")
    if value and not (value.startswith(("https://", "http://")) or is_site_path):
        raise ValueError("Enter a full link starting with https://")
    return value


class HomepageSettingsUpdate(BaseModel):
    learner_count: str = Field(default=DEFAULT_LEARNER_COUNT, min_length=1, max_length=40)

    show_rating: bool = True
    rating_value: str = Field(default=DEFAULT_RATING_VALUE, max_length=10)
    rating_count: str = Field(default=DEFAULT_RATING_COUNT, max_length=20)
    rating_source: str = Field(default=DEFAULT_RATING_SOURCE, max_length=60)

    show_alumni: bool = True
    alumni_heading: str = Field(default=DEFAULT_ALUMNI_HEADING, max_length=120)
    alumni_logos: list[str] = Field(default_factory=lambda: list(ALUMNI_LOGO_KEYS))

    show_testimonials: bool = True
    testimonials_heading: str = Field(default=DEFAULT_TESTIMONIALS_HEADING, max_length=120)

    instructor_bio: str = Field(default=DEFAULT_INSTRUCTOR_BIO, max_length=600)
    instructor_logo_url: str = Field(default="", max_length=500)
    instructor_youtube_url: str = Field(default="", max_length=500)

    @field_validator("learner_count", "rating_value", "rating_count", "rating_source", "alumni_heading",
                     "testimonials_heading", "instructor_bio")
    @classmethod
    def _strip(cls, value: str) -> str:
        return value.strip()

    @field_validator("learner_count")
    @classmethod
    def _learners(cls, value: str) -> str:
        if not value:
            raise ValueError("Enter the learner count to show, for example 10K+")
        return value

    @field_validator("rating_value")
    @classmethod
    def _rating(cls, value: str) -> str:
        if not value:
            return value
        try:
            number = float(value)
        except ValueError as exc:
            raise ValueError("Rating must be a number such as 4.8") from exc
        if not 0 < number <= 5:
            raise ValueError("Rating must be between 0 and 5")
        return value

    @field_validator("alumni_logos")
    @classmethod
    def _logos(cls, value: list[str]) -> list[str]:
        seen: list[str] = []
        for key in value:
            if key in ALUMNI_LOGO_KEYS and key not in seen:
                seen.append(key)
        return seen

    @field_validator("instructor_logo_url", "instructor_youtube_url")
    @classmethod
    def _urls(cls, value: str) -> str:
        return _http_url_or_empty(value)


class HomepageSettingsRead(HomepageSettingsUpdate):
    id: UUID
    # Fixed brand name (owner decision: no personal names on courses).
    instructor_name: str = BRAND_INSTRUCTOR_NAME
    # Logo keys the admin can pick from, in display order.
    available_alumni_logos: list[str] = Field(default_factory=lambda: list(ALUMNI_LOGO_KEYS))

    model_config = {"from_attributes": True}

    # Values read back from the DB are trusted: the input-only checks are
    # overridden (same names) so an older stored value never breaks the read.
    @field_validator("rating_value")
    @classmethod
    def _rating(cls, value: str) -> str:
        return value

    @field_validator("learner_count")
    @classmethod
    def _learners(cls, value: str) -> str:
        return value

    @field_validator("instructor_logo_url", "instructor_youtube_url")
    @classmethod
    def _urls(cls, value: str) -> str:
        return value
