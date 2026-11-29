"""Premium Career: prepaid passes (30 or 365 days) bought as one-time
Razorpay orders (orders.premium_days). A paid pass creates or extends a
PREMIUM Subscription row, so admins can also grant Premium manually from
Admin > Subscriptions. Everything is hidden while
SiteFeatures.premium_enabled is off. Name, prices and the feature list
are the PREMIUM plan definition."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import not_expired_clause
from app.models.order import Order
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.models.user import Role, User

PERIODS = {"monthly": 30, "yearly": 365}
DEFAULT_PRICES = {"monthly": Decimal("399"), "yearly": Decimal("1999")}


async def premium_plan(db: AsyncSession) -> SubscriptionPlanDefinition | None:
    """Premium Career's name, prices and feature list: the PREMIUM plan
    (Admin > Subscriptions & Plans > Plans)."""
    return await db.scalar(select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == SubscriptionPlan.PREMIUM))


def pass_price(plan: SubscriptionPlanDefinition | None, period: str) -> Decimal:
    if plan is None:
        return DEFAULT_PRICES[period]
    if period == "yearly":
        return plan.yearly_price or DEFAULT_PRICES["yearly"]
    return plan.price or DEFAULT_PRICES["monthly"]


async def premium_subscription(db: AsyncSession, user_id) -> Subscription | None:
    return await db.scalar(
        select(Subscription)
        .where(
            Subscription.user_id == user_id,
            Subscription.plan == SubscriptionPlan.PREMIUM,
            Subscription.status == SubscriptionStatus.ACTIVE,
            not_expired_clause(),
        )
        .order_by(Subscription.current_period_end.desc().nulls_first())
        .limit(1)
    )


async def has_premium(db: AsyncSession, user: User | None) -> bool:
    if user is None:
        return False
    if user.role == Role.ADMIN:
        return True
    return await premium_subscription(db, user.id) is not None


async def grant_premium_days(db: AsyncSession, order: Order) -> Subscription:
    """Adds the order's days to the learner's Premium, starting from the end
    of any time they still have left (so renewing early loses nothing)."""
    now = datetime.now(timezone.utc)
    days = timedelta(days=order.premium_days or 0)
    current = await premium_subscription(db, order.user_id)
    if current is not None and current.current_period_end is not None:
        current.current_period_end = max(current.current_period_end, now) + days
        sub = current
    elif current is not None:
        # Open-ended (e.g. granted by an admin with no end): nothing to add.
        sub = current
    else:
        sub = Subscription(
            user_id=order.user_id,
            plan=SubscriptionPlan.PREMIUM,
            status=SubscriptionStatus.ACTIVE,
            source=SubscriptionSource.RAZORPAY,
            amount=order.amount,
            currency=order.currency,
            current_period_end=now + days,
            note=f"Premium Career pass ({order.premium_days} days), order {order.id}",
        )
        db.add(sub)
    await db.commit()
    return sub
