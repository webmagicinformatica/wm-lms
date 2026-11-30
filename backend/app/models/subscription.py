import enum
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class SubscriptionPlan(str, enum.Enum):
    TRIAL = "TRIAL"
    STANDARD = "STANDARD"
    PREMIUM = "PREMIUM"


class SubscriptionStatus(str, enum.Enum):
    CREATED = "CREATED"
    ACTIVE = "ACTIVE"
    HALTED = "HALTED"
    CANCELLED = "CANCELLED"
    COMPLETED = "COMPLETED"


class SubscriptionSource(str, enum.Enum):
    RAZORPAY = "RAZORPAY"
    MANUAL = "MANUAL"
    TRIAL = "TRIAL"


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    plan: Mapped[SubscriptionPlan] = mapped_column(Enum(SubscriptionPlan, name="subscription_plan"))
    status: Mapped[SubscriptionStatus] = mapped_column(
        Enum(SubscriptionStatus, name="subscription_status"), default=SubscriptionStatus.CREATED
    )
    source: Mapped[SubscriptionSource] = mapped_column(
        Enum(SubscriptionSource, name="subscription_source"), default=SubscriptionSource.RAZORPAY
    )
    # Null for MANUAL (admin-comped) subscriptions -- there's no Razorpay
    # entity backing those.
    razorpay_subscription_id: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    # Set from Razorpay's `current_end` on each subscription.charged webhook,
    # or to `created_at + 7 days` for a TRIAL. When set and in the past,
    # app/core/access.py treats the subscription as not live -- this is how
    # trial auto-expiry works without a cron job. For MANUAL (comped) grants
    # it's optional and, if left unset, doesn't cut access off at all.
    current_period_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Set only for MANUAL grants -- who comped this subscription, for audit.
    granted_by_admin_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    note: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # Premium monthly auto-pay (P7, app/services/premium_autopay.py). NULL for
    # every other row. created -> active (first charge) -> pending / halted
    # (a charge failed; Razorpay retries) -> cancelled / completed; also
    # "abandoned" for a checkout that was never paid, "replaced" for a halted
    # (or duplicate) auto-pay swapped for a new one. It is kept apart from
    # `status` on purpose: a failed or cancelled auto-pay keeps status ACTIVE
    # so the member keeps the time they paid for (current_period_end).
    autopay_state: Mapped[str | None] = mapped_column(String(16), nullable=True, index=True)
    # Razorpay's next scheduled debit (the subscription's charge_at), for
    # "renews on <date>"; estimated at checkout, then taken from webhooks.
    autopay_next_charge_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship(foreign_keys=[user_id])
