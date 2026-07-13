import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class RazorpayPaymentStatus(str, enum.Enum):
    CREATED = "CREATED"
    AUTHORIZED = "AUTHORIZED"
    CAPTURED = "CAPTURED"
    FAILED = "FAILED"


class RazorpayPayment(Base):
    __tablename__ = "razorpay_payments"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # Exactly one of order_id / cart_checkout_id is set: a direct single-item
    # "Buy now" purchase points at an Order, a multi-item cart checkout
    # points at a CartCheckout that groups several Orders under one payment.
    order_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("orders.id"), index=True, nullable=True)
    cart_checkout_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("cart_checkouts.id"), index=True, nullable=True
    )
    razorpay_order_id: Mapped[str] = mapped_column(String(255), index=True)
    razorpay_payment_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    razorpay_signature: Mapped[str | None] = mapped_column(String(512), nullable=True)
    status: Mapped[RazorpayPaymentStatus] = mapped_column(
        Enum(RazorpayPaymentStatus, name="razorpay_payment_status"),
        default=RazorpayPaymentStatus.CREATED,
    )
    raw_payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
