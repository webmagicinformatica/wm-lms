from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, model_validator

from app.schemas.course import CourseCatalogItem
from app.schemas.classroom import ClassroomCatalogItem


class CartItemCreate(BaseModel):
    course_id: UUID | None = None
    classroom_id: UUID | None = None
    classroom_batch_id: UUID | None = None

    @model_validator(mode="after")
    def _exactly_one_target(self) -> "CartItemCreate":
        if (self.course_id is None) == (self.classroom_id is None):
            raise ValueError("Provide exactly one of course_id or classroom_id")
        return self


class CartItemRead(BaseModel):
    id: UUID
    course: CourseCatalogItem | None
    classroom: ClassroomCatalogItem | None
    classroom_batch_id: UUID | None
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
    razorpay_key_id: str | None = None


class CartCheckoutVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
