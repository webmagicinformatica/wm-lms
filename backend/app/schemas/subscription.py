from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, EmailStr

from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus


class SubscriptionCheckoutRequest(BaseModel):
    plan: SubscriptionPlan


class SubscriptionCheckoutResponse(BaseModel):
    subscription_id: UUID
    razorpay_subscription_id: str
    razorpay_key_id: str
    amount: Decimal
    currency: str


class SubscriptionVerifyRequest(BaseModel):
    razorpay_subscription_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class SubscriptionRead(BaseModel):
    id: UUID
    plan: SubscriptionPlan
    status: SubscriptionStatus
    amount: Decimal
    currency: str
    current_period_end: datetime | None
    created_at: datetime
    cancelled_at: datetime | None

    model_config = {"from_attributes": True}


# --- Admin ---


class SubscriptionAdminRead(BaseModel):
    id: UUID
    user_id: UUID
    user_email: str
    plan: SubscriptionPlan
    status: SubscriptionStatus
    source: SubscriptionSource
    razorpay_subscription_id: str | None
    amount: Decimal
    currency: str
    current_period_end: datetime | None
    created_at: datetime
    cancelled_at: datetime | None
    granted_by_admin_id: UUID | None
    note: str | None

    @classmethod
    def from_subscription(cls, subscription: Subscription) -> "SubscriptionAdminRead":
        return cls(
            id=subscription.id,
            user_id=subscription.user_id,
            user_email=subscription.user.email,
            plan=subscription.plan,
            status=subscription.status,
            source=subscription.source,
            razorpay_subscription_id=subscription.razorpay_subscription_id,
            amount=subscription.amount,
            currency=subscription.currency,
            current_period_end=subscription.current_period_end,
            created_at=subscription.created_at,
            cancelled_at=subscription.cancelled_at,
            granted_by_admin_id=subscription.granted_by_admin_id,
            note=subscription.note,
        )


class SubscriptionManualGrantRequest(BaseModel):
    email: EmailStr
    plan: SubscriptionPlan
    note: str | None = None


class SubscriptionAdminUpdate(BaseModel):
    """Consolidated edit for the admin subscription edit page. Any field left
    unset is untouched -- current_period_end and note can be explicitly
    cleared by sending `null` for them."""

    plan: SubscriptionPlan | None = None
    status: SubscriptionStatus | None = None
    current_period_end: datetime | None = None
    note: str | None = None


class SubscriptionPlanSummary(BaseModel):
    plan: SubscriptionPlan
    active_count: int
    mrr: Decimal


class SubscriptionSummary(BaseModel):
    active_count: int
    mrr: Decimal
    by_plan: list[SubscriptionPlanSummary]
