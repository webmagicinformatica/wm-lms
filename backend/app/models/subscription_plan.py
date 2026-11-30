import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import JSON, DateTime, Enum, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.subscription import SubscriptionPlan


class SubscriptionPlanDefinition(Base):
    """The editable name/price/feature-list backing each of the two fixed
    monthly tiers. Separate from `Subscription` (one row per subscriber) --
    this is the plan *catalog*, one row per plan, admin-editable.

    Changing `price` creates a new Razorpay Plan (Razorpay plans are
    immutable once created) and swaps `razorpay_plan_id` to it -- new
    checkouts use the new plan/price, existing subscribers keep billing at
    whatever plan their own Razorpay subscription was created against."""

    __tablename__ = "subscription_plan_definitions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    plan: Mapped[SubscriptionPlan] = mapped_column(
        Enum(SubscriptionPlan, name="subscription_plan"), unique=True
    )
    name: Mapped[str] = mapped_column(String(100))
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    # PREMIUM is Premium Career: `price` is its 30-day pass and this its
    # 365-day pass (one-time Razorpay orders, see app/services/premium.py).
    yearly_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    features: Mapped[list[str]] = mapped_column(JSON, default=list)
    # Named on/off switches for gated app features (see
    # app.core.access.PLAN_FEATURES for the known keys, e.g. "job_board",
    # "instructor_connect") -- admin-editable per plan on /admin/premium/plan (legacy plans, shown while subscriptions are on).
    # A key missing from this dict is treated as disabled.
    feature_flags: Mapped[dict[str, bool]] = mapped_column(JSON, default=dict)
    razorpay_plan_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    # PREMIUM only: the Razorpay monthly Plan behind Premium auto-pay (P7-01)
    # and the price it was made for. Created on the first auto-pay sign-up
    # after the monthly price changes (app/services/premium_autopay.py);
    # members already on auto-pay keep the plan they signed up on. Kept apart
    # from razorpay_plan_id, which belongs to the old monthly-plan flow.
    autopay_razorpay_plan_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    autopay_plan_amount: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
