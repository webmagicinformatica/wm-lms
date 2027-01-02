import enum
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.classroom import Classroom
    from app.models.learning_path import LearningPath


class OrderStatus(str, enum.Enum):
    CREATED = "CREATED"
    PAID = "PAID"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class PaymentMethod(str, enum.Enum):
    RAZORPAY = "RAZORPAY"
    MANUAL = "MANUAL"
    FREE = "FREE"


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    # Exactly one of course_id / classroom_id is set (enforced at the schema
    # layer) -- a single Order row covers both a course purchase and a
    # classroom (bundle) purchase so revenue reporting stays unified.
    course_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("courses.id"), nullable=True)
    classroom_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("classrooms.id"), nullable=True)
    # Set instead of course/classroom for a mock-test pack purchase
    # (app/models/mock_test.py); a PAID one unlocks the pack.
    mock_test_pack_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("mock_test_packs.id"), nullable=True, index=True
    )
    # A whole career path in one payment (CP-01); what it gives is in OrderCourse.
    learning_path_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("learning_paths.id"), nullable=True, index=True
    )
    # Premium pass: days of Premium this order buys (30 or 365).
    premium_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # A mock-test pack unlocked with a referral reward credit (free order).
    referral_credit: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    status: Mapped[OrderStatus] = mapped_column(
        Enum(OrderStatus, name="order_status"), default=OrderStatus.CREATED
    )
    payment_method: Mapped[PaymentMethod] = mapped_column(Enum(PaymentMethod, name="payment_method"))
    classroom_batch_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("classroom_batches.id"), nullable=True
    )
    # Set when this Order was created as part of a multi-item cart checkout
    # (see CartCheckout) rather than a direct single-item "Buy now" purchase.
    cart_checkout_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("cart_checkouts.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Something about this purchase an admin has to check, in plain words
    # (services/path_purchase); cleared with "Done" in Admin -> Orders.
    note: Mapped[str | None] = mapped_column(Text, nullable=True)

    course: Mapped["Course | None"] = relationship()
    classroom: Mapped["Classroom | None"] = relationship()
    learning_path: Mapped["LearningPath | None"] = relationship()


class OrderCourse(Base):
    """A course a path order gives, and the part of the payment it stands for
    (₹0 for courses already owned or not open yet). Written when checkout
    starts; the amounts add up to the order's amount."""

    __tablename__ = "order_courses"

    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True)
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("courses.id"), primary_key=True, index=True)
    position: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0, server_default="0")


class OrderCredit(Base):
    """Part of a path order's discount: `amount` came off because of the
    earlier order `source_order_id`. Undoing that order follows these rows."""

    __tablename__ = "order_credits"

    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True)
    source_order_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2))
