from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, model_validator

from app.models.order import OrderStatus, PaymentMethod


class OrderCreate(BaseModel):
    course_id: UUID | None = None
    classroom_id: UUID | None = None
    classroom_batch_id: UUID | None = None

    @model_validator(mode="after")
    def _exactly_one_target(self) -> "OrderCreate":
        if (self.course_id is None) == (self.classroom_id is None):
            raise ValueError("Provide exactly one of course_id or classroom_id")
        return self


class OrderCreateResponse(BaseModel):
    status: Literal["free", "pending", "paid"]
    order_id: UUID
    amount: Decimal
    currency: str
    razorpay_order_id: str | None = None
    razorpay_key_id: str | None = None


class OrderVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class OrderRead(BaseModel):
    id: UUID
    user_id: UUID
    course_id: UUID | None
    classroom_id: UUID | None
    classroom_batch_id: UUID | None
    learning_path_id: UUID | None = None
    cart_checkout_id: UUID | None
    amount: Decimal
    currency: str
    status: OrderStatus
    payment_method: PaymentMethod
    created_at: datetime
    paid_at: datetime | None

    model_config = {"from_attributes": True}


class AdminOrderRead(OrderRead):
    """An order row for the admin orders table, with the buyer and the
    purchased item resolved so the table doesn't need follow-up lookups."""

    user_name: str
    user_email: str
    item_title: str | None
    note: str | None = None


class AdminOrderListResponse(BaseModel):
    items: list[AdminOrderRead]
    total: int
    needs_check: int = 0  # every order with a note, whatever the filters
    page: int
    page_size: int


class OrderByCourse(BaseModel):
    course_id: UUID
    course_title: str
    total_revenue: Decimal
    order_count: int


class OrderByClassroom(BaseModel):
    classroom_id: UUID
    classroom_title: str
    total_revenue: Decimal
    order_count: int


class OrderByLearningPath(BaseModel):
    learning_path_id: UUID
    learning_path_title: str
    total_revenue: Decimal
    order_count: int


class UndoOrderResult(BaseModel):
    removed: int
    kept: int
    also_undone: int  # ₹0 path orders that only this payment had paid for
    flagged: int  # other path orders that got a discount from it, now with a note


class OrderByMonth(BaseModel):
    month: str  # "YYYY-MM"
    total_revenue: Decimal
    order_count: int


class OrderSummary(BaseModel):
    total_revenue: Decimal
    total_orders: int
    by_course: list[OrderByCourse]
    by_classroom: list[OrderByClassroom]
    by_learning_path: list[OrderByLearningPath] = []
    by_month: list[OrderByMonth]
