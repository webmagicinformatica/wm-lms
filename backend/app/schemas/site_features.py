from uuid import UUID

from pydantic import BaseModel


class SiteFeaturesUpdate(BaseModel):
    live_training_enabled: bool
    subscriptions_enabled: bool
    all_courses_free: bool
    lesson_discussions_enabled: bool = True
    ai_assistant_enabled: bool = False
    premium_enabled: bool = False


class SiteFeaturesRead(SiteFeaturesUpdate):
    id: UUID

    model_config = {"from_attributes": True}
