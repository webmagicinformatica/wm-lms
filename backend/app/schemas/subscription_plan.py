from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.models.subscription import SubscriptionPlan


class SubscriptionPlanDefinitionRead(BaseModel):
    plan: SubscriptionPlan
    name: str
    price: Decimal
    yearly_price: Decimal | None = None
    currency: str
    features: list[str]

    model_config = {"from_attributes": True}


class SubscriptionPlanDefinitionAdminRead(SubscriptionPlanDefinitionRead):
    feature_flags: dict[str, bool]
    razorpay_plan_id: str | None
    # PREMIUM: the Razorpay plan behind monthly auto-pay and the price it was
    # made for (P7-01). Empty until the first auto-pay sign-up.
    autopay_razorpay_plan_id: str | None = None
    autopay_plan_amount: Decimal | None = None
    updated_at: datetime


class SubscriptionPlanDefinitionUpdate(BaseModel):
    name: str | None = None
    price: Decimal | None = None
    yearly_price: Decimal | None = None
    features: list[str] | None = None
    feature_flags: dict[str, bool] | None = None
