from uuid import UUID

from pydantic import BaseModel


class SiteFeaturesUpdate(BaseModel):
    live_training_enabled: bool
    subscriptions_enabled: bool
    all_courses_free: bool
    lesson_discussions_enabled: bool = True
    ai_assistant_enabled: bool = False
    premium_enabled: bool = False
    # P6-22..24. Omitted (None) = keep the saved value, so older callers that
    # PUT only the original switches can't silently turn these back on.
    courses_visible: bool | None = None
    signups_enabled: bool | None = None
    emails_enabled: bool | None = None


class SiteFeaturesRead(SiteFeaturesUpdate):
    id: UUID
    courses_visible: bool = True
    signups_enabled: bool = True
    emails_enabled: bool = True

    model_config = {"from_attributes": True}
