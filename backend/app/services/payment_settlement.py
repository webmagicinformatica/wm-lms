"""Marking a one-time Razorpay order PAID, once, from any of three places
(PAY-01, 24 Dec 2026).

A course, Premium pass or mock-test pack order is paid at Razorpay and then
marked PAID here by whichever arrives first:
  1. the browser's verify call (POST /api/orders/{id}/verify),
  2. Razorpay's payment.captured webhook (POST /api/payments/webhook),
  3. the reconcile loop below, which asks Razorpay about recent unpaid orders.

`settle_order` makes the CREATED/FAILED -> PAID step one conditional UPDATE,
so exactly one caller wins and only the winner fulfils the order (enrols the
course, grants Premium days, unlocks the pack). Before this, verify and the
webhook each read the status and then wrote it, so arriving together they
could both fulfil (twice the Premium days).

Why the loop: the browser's verify call is lost when the page dies during the
payment (a deploy restarts the site, the phone closes the tab while the
learner is in the UPI app, the network drops), and then only the webhook can
finish the order. The loop makes that safe even if a webhook never arrives:
every RECONCILE_INTERVAL_SECONDS it looks at orders created in the last
RECONCILE_LOOKBACK (48 h; older orders are never touched, e.g. the 19 Dec
2026 payments the owner decided to leave alone, RZ-04) and settles any whose
Razorpay order has a captured payment of the right amount.
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus

logger = logging.getLogger(__name__)

RECONCILE_INTERVAL_SECONDS = 600
RECONCILE_LOOKBACK = timedelta(hours=48)
# A checkout younger than this is left to the browser and the webhook.
RECONCILE_MIN_AGE = timedelta(minutes=5)
RECONCILE_BATCH = 50


async def settle_order(
    db: AsyncSession,
    order: Order,
    razorpay_payment: RazorpayPayment,
    *,
    payment_id: str | None,
    signature: str | None = None,
    payload: dict | None = None,
) -> bool:
    """Marks `order` PAID and fulfils it, unless someone else already did.
    Returns True if this call did it. Commits."""
    from app.services.enrollment import fulfill_order

    won = await db.scalar(
        update(Order)
        .where(Order.id == order.id, Order.status != OrderStatus.PAID)
        .values(status=OrderStatus.PAID, paid_at=datetime.now(timezone.utc))
        .returning(Order.id)
    )
    if won is None:
        # Already PAID (verify, webhook or loop got there first); the UPDATE
        # changed nothing, so there's nothing to undo.
        return False
    razorpay_payment.status = RazorpayPaymentStatus.CAPTURED
    if payment_id:
        razorpay_payment.razorpay_payment_id = payment_id
    if signature:
        razorpay_payment.razorpay_signature = signature
    if payload is not None:
        razorpay_payment.raw_payload = payload
    await db.commit()
    await db.refresh(order)
    await fulfill_order(db, order)
    return True


def _captured_payment(razorpay_order_id: str, amount_paise: int) -> dict | None:
    """The captured payment of this Razorpay order, if any (blocking SDK call)."""
    from app.services.razorpay_client import get_client

    found = get_client().order.payments(razorpay_order_id)
    for p in (found or {}).get("items") or []:
        if p.get("status") == "captured" and int(p.get("amount") or 0) == amount_paise:
            return p
    return None


async def reconcile_recent_orders(db: AsyncSession, now: datetime | None = None) -> int:
    """Settles recent unpaid orders that Razorpay says were paid. Returns how
    many it settled. Only single-item orders (course, Premium pass, mock-test
    pack, classroom); cart checkouts are switched off."""
    now = now or datetime.now(timezone.utc)
    rows = (
        await db.execute(
            select(Order, RazorpayPayment)
            .join(RazorpayPayment, RazorpayPayment.order_id == Order.id)
            .where(
                Order.payment_method == PaymentMethod.RAZORPAY,
                Order.status.in_((OrderStatus.CREATED, OrderStatus.FAILED)),
                Order.created_at >= now - RECONCILE_LOOKBACK,
                Order.created_at <= now - RECONCILE_MIN_AGE,
                RazorpayPayment.cart_checkout_id.is_(None),
            )
            .order_by(Order.created_at.desc())
            .limit(RECONCILE_BATCH)
        )
    ).all()
    settled = 0
    for order, rp in rows:
        amount_paise = int((Decimal(order.amount) * 100).to_integral_value())
        try:
            payment = await asyncio.to_thread(_captured_payment, rp.razorpay_order_id, amount_paise)
        except Exception:
            logger.warning("payment reconcile: Razorpay lookup failed", exc_info=True)
            continue
        if payment is None:
            continue
        if await settle_order(db, order, rp, payment_id=payment.get("id"), payload={"reconciled": True}):
            settled += 1
            logger.info("payment reconcile: settled an order Razorpay reports as captured")
    return settled


async def reconcile_loop() -> None:
    """Background loop started in app.main's lifespan."""
    from app.config import get_settings
    from app.database import AsyncSessionLocal
    from app.services.error_log import record_error

    await asyncio.sleep(60)  # let the app finish starting
    while True:
        settings = get_settings()
        if settings.razorpay_key_id and settings.razorpay_key_secret:
            try:
                async with AsyncSessionLocal() as db:
                    await reconcile_recent_orders(db)
            except Exception as exc:  # never let the loop die
                await record_error(exc, source="payment_reconcile", method="loop")
        await asyncio.sleep(RECONCILE_INTERVAL_SECONDS)
