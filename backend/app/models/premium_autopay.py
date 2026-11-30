"""Premium monthly auto-pay charges (P7-03, app/services/premium_autopay.py).

One row per Razorpay payment that paid for a month of Premium auto-pay. The
unique razorpay_payment_id is what makes a charge count once: the checkout
return (/api/premium/autopay/verify) and the subscription.activated /
subscription.charged webhooks can all report the same payment, in any order
and any number of times, and only the first one extends Premium. Each row
also points at the PAID Order written for it, so auto-pay money shows in
Admin > Orders, Premium revenue, the funnel and the daily report like a pass.
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class PremiumAutopayCharge(Base):
    __tablename__ = "premium_autopay_charges"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    subscription_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subscriptions.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    order_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    razorpay_payment_id: Mapped[str] = mapped_column(String(64), unique=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    # The first payment of this auto-pay (the sign-up), not a renewal.
    first: Mapped[bool] = mapped_column(Boolean, default=False)
    # checkout (the signature check on return) | webhook
    source: Mapped[str] = mapped_column(String(16))
    # Premium's paid-until date after this charge.
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
