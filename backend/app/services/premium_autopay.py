"""Premium Career monthly auto-pay (P7): a Razorpay subscription that pays
for Premium one month at a time, next to the one-time 30-day and 1-year
passes (app/services/premium.py).

How it fits the "who is Premium" rule
  An auto-pay is a PREMIUM Subscription row with razorpay_subscription_id
  and autopay_state set. It grants Premium exactly like a pass: status ACTIVE
  and current_period_end in the future. current_period_end is the date the
  member has PAID UNTIL; only a payment moves it. autopay_state tracks the
  mandate separately (created, active, pending, halted, cancelled, completed;
  abandoned = an unpaid checkout replaced by a newer one; replaced = a halted
  auto-pay replaced by a new one to change payment method), so a failed or cancelled auto-pay never takes away time that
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
period, under a per-learner advisory lock and a row lock on the
subscription, so the checkout return and any number of webhook deliveries
(replays, out of order) extend it once.

One mandate per learner: start_autopay runs under the per-learner lock and
only replaces an older auto-pay after Razorpay confirms it is cancelled; if
a first payment still lands on a second auto-pay, that one is cancelled at
once and logged for an admin (apply_charge). cancel_autopay cancels every
mandate the learner has. Razorpay SDK calls run in a worker thread
(asyncio.to_thread) and their errors become a clean 502.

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

import asyncio
import calendar
import html
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import and_, exists, func, or_, select, update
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


# --- Razorpay calls -----------------------------------------------------------------------

RAZORPAY_DOWN = "We couldn't reach Razorpay just now. Please try again in a few minutes."
# Razorpay subscription states in which nothing can be charged any more.
RAZORPAY_ENDED = ("cancelled", "completed", "expired")
# How long a new auto-pay checkout can be authorised (Razorpay expire_by).
CHECKOUT_WINDOW = timedelta(hours=1)


async def _razorpay(fn, *args, **kwargs):
    """A razorpay_client call off the event loop (the SDK is blocking), with
    any SDK / network error turned into a clean 502 instead of a raw 500."""
    try:
        return await asyncio.to_thread(fn, *args, **kwargs)
    except AutopayError:
        raise
    except Exception as exc:
        logger.exception("razorpay call %s failed", getattr(fn, "__name__", fn))
        raise AutopayError(502, RAZORPAY_DOWN) from exc


async def _cancel_at_razorpay(razorpay_subscription_id: str, *, unpaid_checkout: bool = False) -> None:
    """Cancels a Razorpay subscription now, strictly: it returns only when
    Razorpay confirms nothing more can be charged (the cancel worked, or the
    subscription had already ended / expired); otherwise AutopayError 502.

    `unpaid_checkout` (replacing a local "created" row): Razorpay may refuse
    to cancel a subscription nobody authorised yet. If it is still `created`,
    with no payment (paid_count 0), and its authorisation window (`expire_by`,
    set to CHECKOUT_WINDOW at creation) has passed or ends within that window,
    it can't start charging on its own, so it counts as replaceable. If it is
    paid in that last stretch anyway, apply_charge stops it as a second
    mandate."""
    try:
        await asyncio.to_thread(rzp.cancel_subscription, razorpay_subscription_id, cancel_at_cycle_end=False)
        return
    except Exception:
        logger.warning("razorpay cancel of %s refused; checking its status", razorpay_subscription_id, exc_info=True)
    try:
        current = await asyncio.to_thread(rzp.fetch_subscription, razorpay_subscription_id)
    except Exception as exc:
        raise AutopayError(502, RAZORPAY_DOWN) from exc
    current = current or {}
    status = str(current.get("status", "")).lower()
    if status in RAZORPAY_ENDED:
        return
    if unpaid_checkout and status == "created" and not int(current.get("paid_count") or 0):
        expire_by = from_unix(current.get("expire_by"))
        if expire_by is not None and expire_by <= datetime.now(timezone.utc) + CHECKOUT_WINDOW:
            return
    raise AutopayError(502, RAZORPAY_DOWN)


# --- per-member lock ------------------------------------------------------------------------

LOCK_NAMESPACE = 0x41505059  # "APPY": pg advisory lock namespace for auto-pay


async def _lock_member(db: AsyncSession, user_id: UUID) -> None:
    """Transaction lock per learner: starting, paying and cancelling auto-pay
    for one learner run one at a time (double clicks, two tabs, a webhook
    racing the checkout return). Always taken before any row lock."""
    key = int.from_bytes(user_id.bytes[:4], "big", signed=True)
    await db.execute(select(func.pg_advisory_xact_lock(LOCK_NAMESPACE, key)))


async def _locked(db: AsyncSession, subscription_id: UUID) -> Subscription | None:
    """The row, locked and re-read (a copy loaded earlier may be stale)."""
    return await db.scalar(
        select(Subscription)
        .where(Subscription.id == subscription_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )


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
    the plan and price they signed up with.

    The usual case (plan exists for the price) is a plain read, no lock. Only
    when a plan must be made is the row locked, re-checked and the new plan
    saved, in a short transaction committed here, so a sign-up never holds
    the plan row while it waits on Razorpay for the subscription. Call it
    before taking any other lock in the same session."""
    query = select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == SubscriptionPlan.PREMIUM)
    plan = await db.scalar(query)
    if plan is None:
        raise AutopayError(503, "Premium isn't set up yet.")
    price = pass_price(plan, "monthly")
    if plan.autopay_razorpay_plan_id and plan.autopay_plan_amount == price:
        return plan
    plan = await db.scalar(query.with_for_update().execution_options(populate_existing=True))
    price = pass_price(plan, "monthly")
    if plan.autopay_razorpay_plan_id and plan.autopay_plan_amount == price:
        await db.commit()
        return plan
    try:
        created = await _razorpay(
            rzp.create_plan, int(price * 100), plan.currency or "INR", f"WebMagic Informatica — {plan.name} (monthly auto-pay)"
        )
    except AutopayError:
        await db.rollback()
        raise
    plan.autopay_razorpay_plan_id = created["id"]
    plan.autopay_plan_amount = price
    await db.commit()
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


def mandate_clause():
    """WHERE on Subscription: an auto-pay that may still be charged. Also a
    paid row still marked created / abandoned (a second mandate whose
    Razorpay cancel failed), so it can be seen and cancelled."""
    return or_(
        Subscription.autopay_state.in_(MANDATE_STATES),
        and_(
            Subscription.autopay_state.in_(("created", "abandoned")),
            Subscription.status == SubscriptionStatus.ACTIVE,
        ),
    )


async def mandate_rows(db: AsyncSession, user_id: UUID, *, lock: bool = False) -> list[Subscription]:
    """Every auto-pay of this learner that still has a mandate (normally at
    most one), regular states first, then newest first."""
    query = (
        select(Subscription)
        .where(Subscription.user_id == user_id, mandate_clause())
        .order_by(Subscription.autopay_state.in_(MANDATE_STATES).desc(), Subscription.created_at.desc())
    )
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    return list(await db.scalars(query))


async def current_autopay(db: AsyncSession, user_id: UUID, now: datetime | None = None) -> Subscription | None:
    """The member's auto-pay to show: one that still has a mandate (any of
    them, newest first), else a cancelled / completed one whose paid time
    hasn't run out."""
    now = now or datetime.now(timezone.utc)
    live = [s for s in await mandate_rows(db, user_id) if s.status == SubscriptionStatus.ACTIVE]
    if live:
        return live[0]
    return await db.scalar(
        select(Subscription)
        .where(
            Subscription.user_id == user_id,
            Subscription.autopay_state.in_(("cancelled", "completed")),
            Subscription.status == SubscriptionStatus.ACTIVE,
            Subscription.current_period_end > now,
        )
        .order_by(Subscription.created_at.desc())
        .limit(1)
    )


async def autopay_info(db: AsyncSession, user_id: UUID) -> AutopayInfo | None:
    sub = await current_autopay(db, user_id)
    if sub is None:
        return None
    return AutopayInfo(
        subscription_id=sub.id,
        # A paid row still marked created / abandoned has a live mandate.
        state=sub.autopay_state if sub.autopay_state in VISIBLE_STATES else "active",
        amount=sub.amount,
        currency=sub.currency,
        paid_until=sub.current_period_end,
        next_charge_at=sub.autopay_next_charge_at if sub.autopay_state == "active" else None,
    )


# --- sign-up (P7-02) --------------------------------------------------------------------


async def start_autopay(db: AsyncSession, user: User) -> dict:
    """Creates the Razorpay subscription and the local CREATED row.
    Refuses while an auto-pay is already on. An unpaid checkout left behind,
    or a halted auto-pay (payments failed), is cancelled at Razorpay first
    and replaced, which is also how a member changes payment method. That
    cancel is strict: if Razorpay doesn't confirm it, nothing new is started,
    so a learner can never end up with two mandates."""
    if not await autopay_available(db):
        raise AutopayError(503, "Monthly auto-pay isn't available right now. You can buy a pass instead.")
    user_id = user.id
    # Before any lock: a plain read, or a short committed transaction if a
    # Razorpay plan must be made for a new price.
    plan = await ensure_autopay_plan(db)
    plan_id, plan_name, plan_currency = plan.autopay_razorpay_plan_id, plan.name, plan.currency or "INR"
    price = plan.autopay_plan_amount or pass_price(plan, "monthly")
    await _lock_member(db, user_id)
    live = await mandate_rows(db, user_id, lock=True)
    if any(r.autopay_state != "halted" for r in live):
        await db.rollback()
        raise AutopayError(409, "Monthly auto-pay is already on. You can manage it in My Profile.")
    unpaid = list(
        await db.scalars(
            select(Subscription)
            .where(
                Subscription.user_id == user_id,
                Subscription.autopay_state == "created",
                Subscription.status == SubscriptionStatus.CREATED,
            )
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    )
    rows = [*live, *unpaid]
    open_ended = await db.scalar(
        select(Subscription.id).where(
            Subscription.user_id == user_id, *premium_pass_clauses(), Subscription.current_period_end.is_(None)
        )
    )
    if open_ended is not None:
        await db.rollback()
        raise AutopayError(409, "You already have Premium with no end date, so there's nothing to pay for.")

    now = datetime.now(timezone.utc)
    try:
        for old in rows:
            await _cancel_at_razorpay(old.razorpay_subscription_id, unpaid_checkout=old.autopay_state == "created")
            if old.autopay_state == "created":
                old.autopay_state = "abandoned"
                old.status = SubscriptionStatus.CANCELLED
            else:
                # A halted auto-pay replaced by a new one: its paid time still
                # counts (and is carried into the new one), and it isn't a
                # cancellation in the reports.
                old.autopay_state = "replaced"
                old.autopay_next_charge_at = None
            old.cancelled_at = old.cancelled_at or now
        created = await _razorpay(
            rzp.create_subscription,
            plan_id,
            notes={"user_id": str(user_id), "kind": AUTOPAY_KIND},
            # An unpaid checkout lapses after this, so it can never block a restart.
            expire_by=int((now + CHECKOUT_WINDOW).timestamp()),
        )
    except AutopayError as exc:
        # Keep what Razorpay already confirmed (old mandates cancelled).
        await db.commit()
        if rows and exc.status_code == 502:
            raise AutopayError(
                502,
                "We couldn't confirm with Razorpay that your earlier auto-pay is cancelled, so we didn't start a new "
                "one. Please try again in a few minutes.",
            ) from exc
        raise
    sub = Subscription(
        user_id=user_id,
        plan=SubscriptionPlan.PREMIUM,
        status=SubscriptionStatus.CREATED,
        source=SubscriptionSource.RAZORPAY,
        razorpay_subscription_id=created["id"],
        amount=price,
        currency=plan_currency,
        autopay_state="created",
        note=f"Premium monthly auto-pay (Razorpay plan {plan_id})",
    )
    db.add(sub)
    name, currency = plan_name, plan_currency
    await db.commit()
    return {
        "subscription_id": created["id"],
        "key_id": get_settings().razorpay_key_id,
        "amount": price,
        "currency": currency,
        "name": name,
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
    ok = await _razorpay(rzp.verify_subscription_signature, razorpay_subscription_id, razorpay_payment_id, razorpay_signature)
    if not ok:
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
    when this payment was already applied. Sends the receipt.

    Money taken always buys its month, whatever the row's state (also after
    an admin "Cancel pass": the payment restores access). If a FIRST payment
    lands on an auto-pay while the learner already has another mandate, the
    new one is cancelled at Razorpay at once and an error is logged for an
    admin to decide on a refund, so two mandates never keep charging."""
    now = now or datetime.now(timezone.utc)
    user_id = await db.scalar(select(Subscription.user_id).where(Subscription.id == subscription_id))
    if user_id is None:
        return None
    await _lock_member(db, user_id)
    sub = await _locked(db, subscription_id)
    first = not await db.scalar(select(exists().where(PremiumAutopayCharge.subscription_id == sub.id)))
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
        # Already applied. Still take the event's next debit date; commit (not
        # rollback) ends the transaction without expiring loaded objects.
        if next_charge_at and sub.autopay_state == "active":
            sub.autopay_next_charge_at = next_charge_at
        await db.commit()
        return None

    other_mandate = None
    if first:
        other_mandate = await db.scalar(
            select(Subscription.id).where(
                Subscription.user_id == sub.user_id,
                Subscription.id != sub.id,
                mandate_clause(),
            )
        )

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
    if sub.autopay_state in (None, "created", "pending", "halted", "abandoned") and other_mandate is None:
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
    razorpay_id = sub.razorpay_subscription_id
    await db.commit()
    if other_mandate is not None:
        await _stop_second_mandate(db, sub.id, razorpay_id, razorpay_payment_id)
    await _send_receipt(db, charge)
    return charge


async def _stop_second_mandate(db: AsyncSession, subscription_id: UUID, razorpay_id: str, payment_id: str) -> None:
    """A learner paid on a second auto-pay while another still had a mandate:
    cancel the new one at Razorpay (they keep the month they paid for) and
    log it for an admin to decide on a refund."""
    from app.services.error_log import record_error

    try:
        await _cancel_at_razorpay(razorpay_id)
        sub = await _locked(db, subscription_id)
        if sub is not None:
            sub.autopay_state = "replaced"  # not a learner cancellation; its month still counts
            sub.autopay_next_charge_at = None
            sub.cancelled_at = sub.cancelled_at or datetime.now(timezone.utc)
        await db.commit()
        note = "cancelled it at Razorpay; the month paid is kept"
    except Exception:
        await db.rollback()
        note = "COULD NOT cancel it at Razorpay: cancel it in the Razorpay dashboard"
    await record_error(
        RuntimeError(
            f"Premium auto-pay: a second mandate was paid ({razorpay_id}, payment {payment_id}) while the learner "
            f"already had auto-pay on; {note}. Decide whether to refund this payment in Razorpay."
        ),
        source="premium_autopay",
        method="second_mandate",
        path=str(subscription_id),
    )


async def handle_webhook(db: AsyncSession, sub: Subscription, event: str, payload: dict) -> str:
    """One Razorpay subscription event for an auto-pay row. Safe to replay."""
    if event not in EVENTS:
        return "ignored"
    body = payload.get("payload") or {}
    entity = (body.get("subscription") or {}).get("entity") or {}
    payment = (body.get("payment") or {}).get("entity") or {}
    charge_at = from_unix(entity.get("charge_at"))
    now = datetime.now(timezone.utc)
    subscription_id, user_id = sub.id, sub.user_id

    if event in ("subscription.activated", "subscription.charged"):
        if payment.get("id") and payment.get("status") not in ("failed", "refunded"):
            raw = payment.get("amount")
            amount = (Decimal(int(raw)) / 100) if raw else sub.amount
            charge = await apply_charge(
                db,
                subscription_id,
                str(payment["id"]),
                amount=amount,
                currency=str(payment.get("currency") or sub.currency),
                source="webhook",
                next_charge_at=charge_at,
            )
            return "ok" if charge else "duplicate"

    # State changes run under the same locks as apply_charge, on fresh values.
    await _lock_member(db, user_id)
    sub = await _locked(db, subscription_id)
    if sub is None:
        await db.commit()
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
        if sub.autopay_state not in MANDATE_STATES or sub.status != SubscriptionStatus.ACTIVE:
            await db.commit()
            return "ignored"
        # A late event about a month that has since been paid: ignore it.
        charges, last_charge = (
            await db.execute(
                select(func.count(PremiumAutopayCharge.id), func.max(PremiumAutopayCharge.created_at)).where(
                    PremiumAutopayCharge.subscription_id == sub.id
                )
            )
        ).one()
        paid_count = entity.get("paid_count")
        event_at = from_unix(payload.get("created_at"))
        if is_stale_failure(paid_count, charges, event_at, last_charge):
            await db.commit()
            return "stale"
        halted = event == "subscription.halted"
        sub.autopay_state = "halted" if halted else "pending"
        sub.autopay_next_charge_at = None
        await db.commit()
        # Once per billing month: pending then halted for the same month is one email.
        cycle = paid_count if paid_count is not None else charges
        await _send_failed(db, sub, f"{sub.id}:{cycle}", halted=halted)
        return "ok"

    # subscription.cancelled / subscription.completed
    was = sub.autopay_state
    if was not in ("abandoned", "replaced"):
        sub.autopay_state = "completed" if event == "subscription.completed" else "cancelled"
    sub.autopay_next_charge_at = None
    sub.cancelled_at = sub.cancelled_at or now
    if sub.status == SubscriptionStatus.CREATED:
        sub.status = SubscriptionStatus.CANCELLED
    await db.commit()
    if was in MANDATE_STATES and sub.status == SubscriptionStatus.ACTIVE:
        await _send_cancelled(db, sub)
    return "ok"


def is_stale_failure(paid_count, charges_applied: int, event_at: datetime | None, last_charge_at: datetime | None) -> bool:
    """A pending / halted event is about a month already paid when Razorpay's
    paid_count (successful charges when the event was raised) is below the
    charges we've applied, or, without paid_count, when the event is older
    than the last charge we applied."""
    if paid_count is not None:
        try:
            return int(paid_count) < int(charges_applied or 0)
        except (TypeError, ValueError):
            pass
    return bool(event_at and last_charge_at and event_at <= last_charge_at)


async def cancel_autopay(db: AsyncSession, user_id: UUID) -> Subscription:
    """Stops every auto-pay mandate this learner has (normally one), now; the
    member keeps Premium until the date they've paid for. Razorpay is told
    first, one mandate at a time: a mandate Razorpay doesn't confirm stays as
    it is here (502), so we never show "cancelled" while it can still charge.
    Returns the auto-pay to show."""
    await _lock_member(db, user_id)
    rows = await mandate_rows(db, user_id, lock=True)
    if not rows:
        await db.rollback()
        raise AutopayError(409, "Auto-pay isn't on.")
    failed = False
    done: list[Subscription] = []
    now = datetime.now(timezone.utc)
    for sub in rows:
        try:
            await _cancel_at_razorpay(sub.razorpay_subscription_id)
        except AutopayError:
            failed = True
            continue
        sub.autopay_state = "cancelled"
        sub.autopay_next_charge_at = None
        sub.cancelled_at = now
        done.append(sub)
    await db.commit()
    if failed:
        raise AutopayError(502, "We couldn't reach Razorpay to cancel auto-pay. Please try again.")
    shown = done[0]
    await db.refresh(shown)
    if shown.status == SubscriptionStatus.ACTIVE:
        await _send_cancelled(db, shown)
    return shown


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
    # "replaced" (a halted auto-pay swapped for a new one) is not a cancellation.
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


async def _send_simple(db: AsyncSession, sub: Subscription, kind: str, ref: str, extra: dict | None = None) -> None:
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
            **(extra or {}),
        }
        pn.send_premium_email(f"premium_{kind}", user.email, context)
    except Exception as exc:
        logger.exception("premium auto-pay email failed")
        await db.rollback()
        from app.services.error_log import record_error

        await record_error(exc, source="premium_autopay", method=kind, path=str(sub.id))


RETRY_LINES = {
    False: "Razorpay will try again over the next few days. To keep Premium without a gap, check your UPI app or bank.",
    True: "Razorpay has stopped trying, so auto-pay is paused. To keep Premium, turn auto-pay on again with another "
    "payment method, or buy a pass.",
}


async def _send_failed(db: AsyncSession, sub: Subscription, ref: str, *, halted: bool) -> None:
    await _send_simple(db, sub, "autopay_failed", ref, {"retry_line": RETRY_LINES[halted]})


async def _send_cancelled(db: AsyncSession, sub: Subscription) -> None:
    await _send_simple(db, sub, "autopay_cancelled", str(sub.id))
