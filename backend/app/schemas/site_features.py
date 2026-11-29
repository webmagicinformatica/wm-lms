from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel


class SiteFeaturesUpdate(BaseModel):
    live_training_enabled: bool
    subscriptions_enabled: bool
    all_courses_free: bool
    lesson_discussions_enabled: bool = True
    ai_assistant_enabled: bool = False
    premium_enabled: bool = False
    # Omitted = keep the saved price.
    premium_monthly_price: Decimal | None = None
    premium_yearly_price: Decimal | None = None


class SiteFeaturesRead(SiteFeaturesUpdate):
    id: UUID
    premium_monthly_price: Decimal
    premium_yearly_price: Decimal

    model_config = {"from_attributes": True}
