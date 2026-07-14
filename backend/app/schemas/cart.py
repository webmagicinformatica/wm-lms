from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, model_validator

from app.models.subscription import SubscriptionPlan
from app.schemas.course import CourseCatalogItem
from app.schemas.classroom import ClassroomCatalogItem
from app.schemas.subscription_plan import SubscriptionPlanDefinitionRead


class CartItemCreate(BaseModel):
    course_id: UUID | None = None
    classroom_id: UUID | None = None
    classroom_batch_id: UUID | None = None
    plan: SubscriptionPlan | None = None

    @model_validator(mode="after")
    def _exactly_one_target(self) -> "CartItemCreate":
        targets = [self.course_id, self.classroom_id, self.plan]
        if sum(t is not None for t in targets) != 1:
            raise ValueError("Provide exactly one of course_id, classroom_id, or plan")
        return self


class CartItemRead(BaseModel):
    id: UUID
    course: CourseCatalogItem | None
    classroom: ClassroomCatalogItem | None
    classroom_batch_id: UUID | None
    plan: SubscriptionPlanDefinitionRead | None = None
    added_at: datetime


class CartRead(BaseModel):
    items: list[CartItemRead]
    item_count: int
    total_amount: Decimal
    currency: str


class CartCheckoutResponse(BaseModel):
    status: Literal["free", "pending", "paid"]
    checkout_id: UUID
    amount: Decimal
    currency: str
    razorpay_order_id: str | None = None
    razorpay_subscription_id: str | None = None
    razorpay_key_id: str | None = None


class CartCheckoutVerifyRequest(BaseModel):
    razorpay_order_id: str | None = None
    razorpay_subscription_id: str | None = None
    razorpay_payment_id: str
    razorpay_signature: str

    @model_validator(mode="after")
    def _exactly_one_id(self) -> "CartCheckoutVerifyRequest":
        if (self.razorpay_order_id is None) == (self.razorpay_subscription_id is None):
            raise ValueError("Provide exactly one of razorpay_order_id or razorpay_subscription_id")
        return self
