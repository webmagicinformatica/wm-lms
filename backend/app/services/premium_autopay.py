"""Premium Career monthly auto-pay (P7): a Razorpay subscription that pays
for Premium one month at a time, next to the one-time 30-day and 1-year
passes (app/services/premium.py).

How it fits the "who is Premium" rule
  An auto-pay is a PREMIUM Subscription row with razorpay_subscription_id
  and autopay_state set. It grants Premium exactly like a pass: status ACTIVE
  and current_period_end in the future. current_period_end is the date the
  member has PAID UNTIL; only a payment moves it. autopay_state tracks the
  mandate separately (created, active, pending, halted, cancelled, completed,
  abandoned), so a failed or cancelled auto-pay never takes away time that
  was paid for: status stays ACTIVE and access ends on current_period_end.

Flow
  1. start_autopay: the Razorpay monthly Plan for the current monthly price
     is created or reused (ensure_autopay_plan, P7-01), a Razorpay
     subscription is created (notes: user_id, kind=premium_autopay) and a
     local row is saved with status CREATED / autopay_state "created" (it
     grants nothing yet). The browser opens Razorpay Checkout with the
     subscription id (UPI AutoPay, card or e-mandate).
  2. confirm_checkout: on return, the signature (payment id + subscription
     id) is checked and the first payment is applied at once.
  3. Webhooks (handle_webhook, from POST /api/subscriptions/webhook):
     subscription.activated / subscription.charged apply the payment they
     carry; pending / halted mark a payment problem and email the member
     once per billing month; cancelled / completed stop renewals.

Each payment counts once (apply_charge): the payment id is inserted into
premium_autopay_charges (unique) in the same transaction that extends the
period, under a row lock on the subscription, so the checkout return and
any number of webhook deliveries (replays, out of order) extend it once.

Period math (pure functions below, unit-tested)
  - First payment: one calendar month from the later of now and the end of
    any other live Premium pass the member holds, plus one day of grace (so
    the next monthly debit, due a month after sign-up, lands before access
    would lapse). A member with a pass keeps all of it: auto-pay months are
    added after it ("extend", not "start later").
  - Each later payment: one calendar month from the later of now and the
    current paid-until date. Charged on time, that keeps the one-day lead
    without drifting.
  - Both are floored at Razorpay's next debit (the webhook's charge_at) plus
    the day of grace, so month-end dates (31st -> 28 Feb -> 28 Mar) can never
    end access before the next payment is due.
Every payment also writes a PAID Order (premium_days=30), so the money shows
in Admin > Orders, Premium revenue, the funnel and the daily report.
"""

import calendar
import html
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import exists, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.premium_autopay import PremiumAutopayCharge
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.models.user import Role, User
from app.services import razorpay_client as rzp
from app.services.premium import pass_price, premium_pass_clauses

logger = logging.getLogger(__name__)

AUTOPAY_KIND = "premium_autopay"
# A mandate exists and may still be charged.
MANDATE_STATES = ("active", "pending", "halted")
# Shown to the member (My Profile, /premium).
VISIBLE_STATES = ("active", "pending", "halted", "cancelled", "completed")
FIRST_PERIOD_GRACE = timedelta(days=1)
ORDER_DAYS = 30  # premium_days on the Order written for each payment
EVENTS = {
    "subscription.activated",
    "subscription.charged",
    "subscription.pending",
    "subscription.halted",
    "subscription.cancelled",
    "subscription.completed",
}


class AutopayError(Exception):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


# --- period math ---------------------------------------------------------------------


def add_months(value: datetime, months: int = 1) -> datetime:
    """Same day `months` later, clamped to the month's last day (31 Jan -> 28/29 Feb)."""
    index = value.month - 1 + months
    year, month = value.year + index // 12, index % 12 + 1
    return value.replace(year=year, month=month, day=min(value.day, calendar.monthrange(year, month)[1]))


def first_period_end(
    now: datetime, carry_from: datetime | None = None, next_charge_at: datetime | None = None
) -> datetime:
    """Paid-until after the first payment: a month after the later of now and
    the end of the member's other live pass, plus a day of grace; never
    before Razorpay's next debit plus that grace."""
    base = max(now, carry_from) if carry_from else now
    end = add_months(base) + FIRST_PERIOD_GRACE
    return max(end, next_charge_at + FIRST_PERIOD_GRACE) if next_charge_at else end


def renewal_period_end(
    now: datetime, current_end: datetime | None, next_charge_at: datetime | None = None
) -> datetime:
    """Paid-until after a renewal: a month after the later of now and the
    current paid-until date, and never before Razorpay's next debit plus a
    day of grace. That floor matters at month ends: a sign-up on the 30th is
    debited on 28 Feb and then 30 Mar, while "a month after 28 Feb" is only
    28 Mar, which would leave a two-day gap without it."""
    base = max(now, current_end) if current_end else now
    end = add_months(base)
    return max(end, next_charge_at + FIRST_PERIOD_GRACE) if next_charge_at else end


def from_unix(value) -> datetime | None:
    try:
        return datetime.fromtimestamp(int(value), tz=timezone.utc) if value else None
    except (TypeError, ValueError, OverflowError, OSError):
        return None


# --- availability and the Razorpay plan (P7-01) -----------------------------------------


def autopay_configured() -> bool:
    """Razorpay keys and the webhook secret are all set. Without the webhook
    secret renewals could never be recorded, so auto-pay stays hidden."""
    s = get_settings()
    return bool(s.razorpay_key_id and s.razorpay_key_secret and s.razorpay_webhook_secret)


async def autopay_available(db: AsyncSession) -> bool:
    from app.services.site_features import get_site_features

    return autopay_configured() and bool((await get_site_features(db)).premium_enabled)


async def ensure_autopay_plan(db: AsyncSession) -> SubscriptionPlanDefinition:
    """The PREMIUM plan with a Razorpay monthly Plan for its current monthly
    price: reused while the price is unchanged, otherwise a new Razorpay Plan
    is made (Razorpay plans can't change). Members already on auto-pay keep
    the plan and price they signed up with. The row lock stops two sign-ups
    from both creating one."""
    plan = await db.scalar(
        select(SubscriptionPlanDefinition)
        .where(SubscriptionPlanDefinition.plan == SubscriptionPlan.PREMIUM)
        .with_for_update()
    )
    if plan is None:
        raise AutopayError(503, "Premium isn't set up yet.")
    price = pass_price(plan, "monthly")
    if plan.autopay_razorpay_plan_id and plan.autopay_plan_amount == price:
        return plan
    created = rzp.create_plan(int(price * 100), plan.currency or "INR", f"WebMagic Informatica — {plan.name} (monthly auto-pay)")
    plan.autopay_razorpay_plan_id = created["id"]
    plan.autopay_plan_amount = price
    await db.flush()
    logger.info("premium auto-pay: Razorpay plan %s for %s", created["id"], price)
    return plan


# --- member status ---------------------------------------------------------------------


@dataclass
class AutopayInfo:
    subscription_id: UUID
    state: str
    amount: Decimal
    currency: str
    paid_until: datetime | None
    next_charge_at: datetime | None


async def current_autopay(db: AsyncSession, user_id: UUID, now: datetime | None = None) -> Subscription | None:
    """The member's auto-pay to show: the newest one that still has a mandate,
    or a cancelled / completed one whose paid time hasn't run out."""
    now = now or datetime.now(timezone.utc)
    rows = await db.scalars(
        select(Subscription)
        .where(
            Subscription.user_id == user_id,
            Subscription.autopay_state.in_(VISIBLE_STATES),
            Subscription.status == SubscriptionStatus.ACTIVE,
        )
        .order_by(Subscription.created_at.desc())
        .limit(5)
    )
    for sub in rows:
        if sub.autopay_state in MANDATE_STATES:
            return sub
        if sub.current_period_end and sub.current_period_end > now:
            return sub
    return None


async def autopay_info(db: AsyncSession, user_id: UUID) -> AutopayInfo | None:
    sub = await current_autopay(db, user_id)
    if sub is None:
        return None
    return AutopayInfo(
        subscription_id=sub.id,
        state=sub.autopay_state or "active",
        amount=sub.amount,
        currency=sub.currency,
        paid_until=sub.current_period_end,
        next_charge_at=sub.autopay_next_charge_at if sub.autopay_state == "active" else None,
    )


# --- sign-up (P7-02) --------------------------------------------------------------------


async def start_autopay(db: AsyncSession, user: User) -> dict:
    """Creates the Razorpay subscription and the local CREATED row.
    Refuses while an auto-pay is already on; a halted one (payments failed)
    or an unpaid checkout left behind is cancelled and replaced, so turning
    auto-pay on again is also how a member changes payment method."""
    if not await autopay_available(db):
        raise AutopayError(503, "Monthly auto-pay isn't available right now. You can buy a pass instead.")
    rows = list(
        await db.scalars(
            select(Subscription).where(
                Subscription.user_id == user.id,
                Subscription.autopay_state.in_(("created", "active", "pending", "halted")),
            )
        )
    )
    if any(r.autopay_state in ("active", "pending") for r in rows):
        raise AutopayError(409, "Monthly auto-pay is already on. You can manage it in My Profile.")
    open_ended = await db.scalar(
        select(Subscription.id).where(
            Subscription.user_id == user.id, *premium_pass_clauses(), Subscription.current_period_end.is_(None)
        )
    )
    if open_ended is not None:
        raise AutopayError(409, "You already have Premium with no end date, so there's nothing to pay for.")

    plan = await ensure_autopay_plan(db)
    now = datetime.now(timezone.utc)
    for old in rows:
        # An unpaid checkout has no mandate; a halted one stopped charging.
        # Either way nothing real is lost if Razorpay doesn't know it any more.
        rzp.cancel_subscription_best_effort(old.razorpay_subscription_id)
        if old.autopay_state == "created":
            old.autopay_state = "abandoned"
            old.status = SubscriptionStatus.CANCELLED
        else:
            old.autopay_state = "cancelled"
            old.autopay_next_charge_at = None
        old.cancelled_at = old.cancelled_at or now

    created = rzp.create_subscription(
        plan.autopay_razorpay_plan_id, notes={"user_id": str(user.id), "kind": AUTOPAY_KIND}
    )
    price = plan.autopay_plan_amount or pass_price(plan, "monthly")
    sub = Subscription(
        user_id=user.id,
        plan=SubscriptionPlan.PREMIUM,
        status=SubscriptionStatus.CREATED,
        source=SubscriptionSource.RAZORPAY,
        razorpay_subscription_id=created["id"],
        amount=price,
        currency=plan.currency or "INR",
        autopay_state="created",
        note=f"Premium monthly auto-pay (Razorpay plan {plan.autopay_razorpay_plan_id})",
    )
    db.add(sub)
    await db.commit()
    return {
        "subscription_id": created["id"],
        "key_id": get_settings().razorpay_key_id,
        "amount": price,
        "currency": sub.currency,
        "name": plan.name,
    }


async def confirm_checkout(
    db: AsyncSession, user: User, razorpay_subscription_id: str, razorpay_payment_id: str, razorpay_signature: str
) -> Subscription:
    """The Checkout handler's response: verify the signature, then apply the
    first payment straight away (the webhook is the backup)."""
    sub = await db.scalar(
        select(Subscription).where(
            Subscription.razorpay_subscription_id == razorpay_subscription_id,
            Subscription.user_id == user.id,
            Subscription.autopay_state.is_not(None),
        )
    )
    if sub is None:
        raise AutopayError(404, "We couldn't find that auto-pay sign-up.")
    if not rzp.verify_subscription_signature(razorpay_subscription_id, razorpay_payment_id, razorpay_signature):
        raise AutopayError(400, "We couldn't verify this payment. If money was taken, it will be confirmed shortly.")
    await apply_charge(db, sub.id, razorpay_payment_id, amount=sub.amount, currency=sub.currency, source="checkout")
    await db.refresh(sub)
    return sub


# --- payments (P7-03) -------------------------------------------------------------------


@dataclass
class Charge:
    subscription_id: UUID
    user_id: UUID
    order_id: UUID
    first: bool
    amount: Decimal
    currency: str
    paid_on: datetime
    period_end: datetime
    next_charge_at: datetime | None


async def apply_charge(
    db: AsyncSession,
    subscription_id: UUID,
    razorpay_payment_id: str,
    *,
    amount: Decimal,
    currency: str,
    source: str,
    next_charge_at: datetime | None = None,
    now: datetime | None = None,
) -> Charge | None:
    """Extends Premium for one paid month, once per payment id. Returns None
    when this payment was already applied. Sends the receipt."""
    now = now or datetime.now(timezone.utc)
    # Locked and re-read (populate_existing): a row loaded earlier in this
    # session may be stale by the time the lock is ours.
    sub = await db.scalar(
        select(Subscription)
        .where(Subscription.id == subscription_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if sub is None:
        return None
    first = not await db.scalar(
        select(exists().where(PremiumAutopayCharge.subscription_id == sub.id))
    )
    if first:
        carry = await db.scalar(
            select(func.max(Subscription.current_period_end)).where(
                Subscription.user_id == sub.user_id, Subscription.id != sub.id, *premium_pass_clauses()
            )
        )
        new_end = first_period_end(now, carry, next_charge_at)
    else:
        new_end = renewal_period_end(now, sub.current_period_end, next_charge_at)

    charge_id = await db.scalar(
        insert(PremiumAutopayCharge)
        .values(
            subscription_id=sub.id,
            user_id=sub.user_id,
            razorpay_payment_id=razorpay_payment_id,
            amount=amount,
            currency=currency,
            first=first,
            source=source,
            period_end=new_end,
            created_at=now,
        )
        .on_conflict_do_nothing(index_elements=["razorpay_payment_id"])
        .returning(PremiumAutopayCharge.id)
    )
    if charge_id is None:
        # Already applied. Commit (not rollback) just ends the transaction and
        # releases the lock without expiring the caller's loaded objects.
        await db.commit()
        return None

    order = Order(
        user_id=sub.user_id,
        amount=amount,
        currency=currency,
        status=OrderStatus.PAID,
        payment_method=PaymentMethod.RAZORPAY,
        premium_days=ORDER_DAYS,
        created_at=now,
        paid_at=now,
    )
    db.add(order)
    await db.flush()
    await db.execute(update(PremiumAutopayCharge).where(PremiumAutopayCharge.id == charge_id).values(order_id=order.id))
    sub.current_period_end = new_end
    sub.status = SubscriptionStatus.ACTIVE
    if sub.autopay_state in (None, "created", "pending", "halted", "abandoned"):
        sub.autopay_state = "active"
    if sub.autopay_state == "active":
        sub.autopay_next_charge_at = next_charge_at or add_months(now)
    charge = Charge(
        subscription_id=sub.id,
        user_id=sub.user_id,
        order_id=order.id,
        first=first,
        amount=amount,
        currency=currency,
        paid_on=now,
        period_end=new_end,
        next_charge_at=sub.autopay_next_charge_at,
    )
    await db.commit()
    await _send_receipt(db, charge)
    return charge


async def handle_webhook(db: AsyncSession, sub: Subscription, event: str, payload: dict) -> str:
    """One Razorpay subscription event for an auto-pay row. Safe to replay."""
    if event not in EVENTS:
        return "ignored"
    body = payload.get("payload") or {}
    entity = (body.get("subscription") or {}).get("entity") or {}
    payment = (body.get("payment") or {}).get("entity") or {}
    charge_at = from_unix(entity.get("charge_at"))
    now = datetime.now(timezone.utc)

    if event in ("subscription.activated", "subscription.charged"):
        if payment.get("id") and payment.get("status") not in ("failed", "refunded"):
            raw = payment.get("amount")
            amount = (Decimal(int(raw)) / 100) if raw else sub.amount
            charge = await apply_charge(
                db,
                sub.id,
                str(payment["id"]),
                amount=amount,
                currency=str(payment.get("currency") or sub.currency),
                source="webhook",
                next_charge_at=charge_at,
            )
            return "ok" if charge else "duplicate"

    # State changes run under the same row lock as apply_charge, on fresh values.
    sub = await db.scalar(
        select(Subscription).where(Subscription.id == sub.id).with_for_update().execution_options(populate_existing=True)
    )
    if sub is None:
        return "ignored"

    if event in ("subscription.activated", "subscription.charged"):
        # activated without a payment: the mandate is live; Premium starts
        # when the payment itself is reported.
        if sub.autopay_state in ("pending", "halted") and sub.status == SubscriptionStatus.ACTIVE:
            sub.autopay_state = "active"
        if charge_at and sub.autopay_state == "active":
            sub.autopay_next_charge_at = charge_at
        await db.commit()
        return "ok"

    if event in ("subscription.pending", "subscription.halted"):
        # Nothing to do for a mandate that's over, or one never paid for.
        if sub.autopay_state in ("cancelled", "completed", "abandoned") or sub.status != SubscriptionStatus.ACTIVE:
            await db.commit()
            return "ignored"
        sub.autopay_state = "pending" if event == "subscription.pending" else "halted"
        sub.autopay_next_charge_at = None
        await db.commit()
        # Once per billing month: pending then halted for the same month is one email.
        cycle = entity.get("paid_count")
        ref = f"{sub.id}:{cycle if cycle is not None else (sub.current_period_end or now).date().isoformat()}"
        await _send_failed(db, sub, ref)
        return "ok"

    # subscription.cancelled / subscription.completed
    was = sub.autopay_state
    if was != "abandoned":
        sub.autopay_state = "completed" if event == "subscription.completed" else "cancelled"
    sub.autopay_next_charge_at = None
    sub.cancelled_at = sub.cancelled_at or now
    if sub.status == SubscriptionStatus.CREATED:
        sub.status = SubscriptionStatus.CANCELLED
    await db.commit()
    if was in MANDATE_STATES and sub.status == SubscriptionStatus.ACTIVE:
        await _send_cancelled(db, sub)
    return "ok"


async def cancel_autopay(db: AsyncSession, sub: Subscription) -> Subscription:
    """Stops future payments now; the member keeps Premium until the date
    they've paid for (current_period_end). Razorpay is told first: if that
    fails nothing changes here, so we never show "cancelled" while a mandate
    can still be charged."""
    if sub.autopay_state not in MANDATE_STATES:
        raise AutopayError(409, "Auto-pay isn't on.")
    try:
        rzp.cancel_subscription(sub.razorpay_subscription_id, cancel_at_cycle_end=False)
    except Exception as exc:
        logger.exception("premium auto-pay cancel failed")
        raise AutopayError(502, "We couldn't reach Razorpay to cancel auto-pay. Please try again.") from exc
    sub.autopay_state = "cancelled"
    sub.autopay_next_charge_at = None
    sub.cancelled_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(sub)
    if sub.status == SubscriptionStatus.ACTIVE:
        await _send_cancelled(db, sub)
    return sub


# --- reports (P7-06) --------------------------------------------------------------------


async def autopay_counts_between(db: AsyncSession, start: datetime, end: datetime) -> dict[str, int]:
    """Auto-pay starts (first payments), renewals and cancellations in [start, end)."""
    started, renewed = (
        await db.execute(
            select(
                func.count(PremiumAutopayCharge.id).filter(PremiumAutopayCharge.first.is_(True)),
                func.count(PremiumAutopayCharge.id).filter(PremiumAutopayCharge.first.is_(False)),
            ).where(PremiumAutopayCharge.created_at >= start, PremiumAutopayCharge.created_at < end)
        )
    ).one()
    cancelled = await db.scalar(
        select(func.count(Subscription.id)).where(
            Subscription.autopay_state == "cancelled",
            Subscription.status == SubscriptionStatus.ACTIVE,
            Subscription.cancelled_at >= start,
            Subscription.cancelled_at < end,
        )
    )
    return {"started": int(started or 0), "renewed": int(renewed or 0), "cancelled": int(cancelled or 0)}


async def autopay_order_ids(db: AsyncSession, order_ids) -> set:
    """Which of these orders paid for an auto-pay month."""
    order_ids = list(order_ids)
    if not order_ids:
        return set()
    return set(
        await db.scalars(select(PremiumAutopayCharge.order_id).where(PremiumAutopayCharge.order_id.in_(order_ids)))
    )


# --- emails (P7-05) ---------------------------------------------------------------------


def _manage_urls() -> dict[str, str]:
    from app.services.premium_notifications import site_url

    return {
        "manage_url": site_url("/student/profile?tab=security#premium"),
        "renew_url": site_url("/premium?from=autopay-email"),
        "dashboard_url": site_url("/student"),
    }


async def _member(db: AsyncSession, user_id: UUID) -> User | None:
    user = await db.get(User, user_id)
    if user is None or user.role == Role.ADMIN or not user.email:
        return None
    return user


async def _send_receipt(db: AsyncSession, charge: Charge) -> None:
    """premium_autopay_started (first payment) or premium_autopay_renewed."""
    from app.services import premium_notifications as pn

    try:
        user = await _member(db, charge.user_id)
        if user is None:
            return
        kind = "autopay_started" if charge.first else "autopay_renewed"
        if not await pn.claim(db, user.id, kind, f"order:{charge.order_id}", "email", datetime.now(timezone.utc)):
            return
        e = html.escape
        money = pn.rupees(charge.amount) if charge.currency == "INR" else f"{charge.currency} {charge.amount}"
        valid_until = pn.india_date(charge.period_end)
        next_date = pn.india_date(charge.next_charge_at) if charge.next_charge_at else ""
        order_ref = "Order WM-" + str(charge.order_id)[:8].upper()
        lines = [
            f"<strong>{'Plan' if charge.first else 'Added'}:</strong> Premium Career, monthly auto-pay"
            + ("" if charge.first else " (1 month)"),
            f"<strong>Amount paid:</strong> {e(money)}",
            f"<strong>Paid on:</strong> {e(pn.india_date(charge.paid_on))}",
            f"<strong>Premium until:</strong> {e(valid_until)}",
        ]
        if next_date:
            lines.append(f"<strong>Next payment:</strong> {e(money)} on {e(next_date)}")
        context = {
            **pn.common_urls(),
            **_manage_urls(),
            "user_name": pn.first_name(user),
            "receipt_lines": "<br>".join(lines),
            "amount_paid": money,
            "monthly_amount": money,
            "paid_on": pn.india_date(charge.paid_on),
            "valid_until": valid_until,
            "next_charge_date": next_date,
            "order_ref": order_ref,
        }
        if charge.first:
            steps = [s for s in await pn.getting_started(db, user) if not s["done"]]
            context["first_steps"] = pn._first_steps_html(steps, False)
            context["features_list"] = pn.features_list(await _plan(db))
        pn.send_premium_email(f"premium_{kind}", user.email, context)
    except Exception as exc:  # a notification must never fail a payment
        logger.exception("premium auto-pay receipt failed")
        await db.rollback()
        from app.services.error_log import record_error

        await record_error(exc, source="premium_autopay", method="receipt", path=str(charge.order_id))


async def _plan(db: AsyncSession):
    from app.services.premium import premium_plan

    return await premium_plan(db)


async def _send_simple(db: AsyncSession, sub: Subscription, kind: str, ref: str) -> None:
    from app.services import premium_notifications as pn

    try:
        user = await _member(db, sub.user_id)
        if user is None:
            return
        if not await pn.claim(db, user.id, kind, ref, "email", datetime.now(timezone.utc)):
            return
        money = pn.rupees(sub.amount) if sub.currency == "INR" else f"{sub.currency} {sub.amount}"
        context = {
            **pn.common_urls(),
            **_manage_urls(),
            "user_name": pn.first_name(user),
            "valid_until": pn.india_date(sub.current_period_end) if sub.current_period_end else "today",
            "monthly_amount": money,
        }
        pn.send_premium_email(f"premium_{kind}", user.email, context)
    except Exception as exc:
        logger.exception("premium auto-pay email failed")
        await db.rollback()
        from app.services.error_log import record_error

        await record_error(exc, source="premium_autopay", method=kind, path=str(sub.id))


async def _send_failed(db: AsyncSession, sub: Subscription, ref: str) -> None:
    await _send_simple(db, sub, "autopay_failed", ref)


async def _send_cancelled(db: AsyncSession, sub: Subscription) -> None:
    await _send_simple(db, sub, "autopay_cancelled", str(sub.id))
