"""Premium Career: prepaid passes (30 or 365 days) bought as one-time
Razorpay orders (orders.premium_days). A paid pass creates or extends a
PREMIUM Subscription row, so admins can also grant Premium manually from
Admin > Premium > Members. Everything is hidden while
SiteFeatures.premium_enabled is off. Name, prices and the feature list
are the PREMIUM plan definition.

Monthly auto-pay (P7, app/services/premium_autopay.py) is a third way in: a
Razorpay subscription whose PREMIUM row works like a pass (ACTIVE, ends on
the date paid for) and is extended by each monthly payment. A pass bought
while auto-pay is on extends that row too (grant_premium_days picks the
latest-ending live row), so nothing paid for is lost either way.

WHO IS PREMIUM -- this module is the only place that decides it:
an admin, or a user with an ACTIVE, unexpired PREMIUM subscription (a pass;
current_period_end NULL means open-ended, e.g. granted with no end date).
  - has_premium(db, user)     one user (route gates, status endpoints)
  - premium_user_ids(db, ids) a page of users at once (admin tables)
  - is_premium_clause()       a WHERE clause on User for list filters/counts
  - premium_pass_clauses()    the pass-holder conditions on Subscription
Instructors are not Premium by role. Other checks that look similar but mean
something else (course access, old-plan perks, the job_board plan feature)
live in core/access.py; docs/HANDOFF.md "Who is Premium" lists them."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import and_, or_, select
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
    (Admin > Premium > Plan & prices)."""
    return await db.scalar(select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == SubscriptionPlan.PREMIUM))


def pass_price(plan: SubscriptionPlanDefinition | None, period: str) -> Decimal:
    if plan is None:
        return DEFAULT_PRICES[period]
    if period == "yearly":
        return plan.yearly_price or DEFAULT_PRICES["yearly"]
    return plan.price or DEFAULT_PRICES["monthly"]


def premium_pass_clauses() -> tuple:
    """WHERE conditions on Subscription for a live Premium pass: PREMIUM plan,
    ACTIVE, not past current_period_end."""
    return (
        Subscription.plan == SubscriptionPlan.PREMIUM,
        Subscription.status == SubscriptionStatus.ACTIVE,
        not_expired_clause(),
    )


def held_premium_clause():
    """WHERE condition on Subscription for a row that ever gave Premium: it
    leaves out monthly auto-pay checkouts that were never paid (P7; status
    CREATED, or "abandoned" once replaced by a newer checkout). For "had a
    pass before" checks and the admin Members list."""
    return and_(
        Subscription.status != SubscriptionStatus.CREATED,
        or_(Subscription.autopay_state.is_(None), Subscription.autopay_state != "abandoned"),
    )


def premium_pass_holder_ids():
    """SELECT of user ids holding a live Premium pass (no admins: they have no
    pass). Use is_premium_clause() when the answer should include admins."""
    return select(Subscription.user_id).where(*premium_pass_clauses())


def is_premium_clause():
    """WHERE clause on User: the SQL form of has_premium(), for lists and
    counts (admin users, candidates)."""
    return or_(User.role == Role.ADMIN, User.id.in_(premium_pass_holder_ids()))


async def premium_subscription(db: AsyncSession, user_id) -> Subscription | None:
    """The user's live Premium pass (the latest-ending one), if any."""
    return await db.scalar(
        select(Subscription)
        .where(Subscription.user_id == user_id, *premium_pass_clauses())
        .order_by(Subscription.current_period_end.desc().nulls_first())
        .limit(1)
    )


async def has_premium(db: AsyncSession, user: User | None) -> bool:
    """Is this user Premium: an admin, or a live Premium pass."""
    if user is None:
        return False
    if user.role == Role.ADMIN:
        return True
    return await premium_subscription(db, user.id) is not None


async def premium_user_ids(db: AsyncSession, user_ids) -> set:
    """Which of these users are Premium (has_premium for many, one query)."""
    user_ids = list(user_ids)
    found: set = set()
    # Chunked: asyncpg caps a statement at 32767 bind parameters (CSV exports).
    for start in range(0, len(user_ids), 5000):
        chunk = user_ids[start : start + 5000]
        found.update(await db.scalars(select(User.id).where(User.id.in_(chunk), is_premium_clause())))
    return found


async def grant_premium_days(db: AsyncSession, order: Order) -> Subscription:
    """Adds the order's days to the learner's Premium, starting from the end
    of any time they still have left (so renewing early loses nothing)."""
    now = datetime.now(timezone.utc)
    days = timedelta(days=order.premium_days or 0)
    current = await premium_subscription(db, order.user_id)
    if current is not None:
        # Locked and re-read: this may be a monthly auto-pay row that a
        # payment webhook is extending at the same moment (premium_autopay
        # .apply_charge takes the same row lock), so neither overwrites the other.
        current = await db.scalar(
            select(Subscription)
            .where(Subscription.id == current.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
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
