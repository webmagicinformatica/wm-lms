"""Read-only payment reconciliation check: did anyone pay without getting
what they paid for? Changes nothing. Prints counts and dates only (no names,
emails or ids), so its output is safe in a public Actions log.

Checks, for the last N days (default 30):
  1. Razorpay's captured payments against this site: each one's Razorpay
     order must be a checkout we know (razorpay_payments) whose order or cart
     checkout is PAID, or a Premium auto-pay charge we recorded.
  2. On the site: PAID course orders with no enrolment, and Razorpay rows
     marked CAPTURED whose order isn't PAID.
  3. Checkout attempts that never got a Razorpay order (the order create
     failed or timed out, e.g. the ReadTimeouts of 14-23 Dec 2026). Nobody
     can pay those: the payment window never opened. Counted for the record.

Usage: python -m app.scripts.payment_reconcile_check [days]
"""

import asyncio
import sys
from collections import Counter
from datetime import datetime, timedelta, timezone

from sqlalchemy import exists, func, select

from app.database import AsyncSessionLocal
from app.models.cart_checkout import CartCheckout
from app.models.enrollment import Enrollment
from app.models.order import Order, OrderCourse, OrderStatus, PaymentMethod
from app.models.premium_autopay import PremiumAutopayCharge
from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus
from app.services import razorpay_client

IST = timezone(timedelta(hours=5, minutes=30))
PAGE = 100


def _day(dt: datetime) -> str:
    return dt.astimezone(IST).strftime("%d %b %Y")


def _razorpay_captured(since: datetime, until: datetime) -> list[dict]:
    client = razorpay_client.get_client()
    out: list[dict] = []
    skip = 0
    while True:
        page = client.payment.all(
            {"from": int(since.timestamp()), "to": int(until.timestamp()), "count": PAGE, "skip": skip}
        )
        items = (page or {}).get("items") or []
        out += [p for p in items if p.get("status") == "captured"]
        if len(items) < PAGE:
            return out
        skip += PAGE


async def main(days: int) -> None:
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=days)
    print(f"=== Payment reconciliation, last {days} days ({_day(since)} to {_day(now)}, India time). Read-only.")

    async with AsyncSessionLocal() as db:
        # 1. Razorpay side.
        try:
            captured = await asyncio.to_thread(_razorpay_captured, since, now)
        except Exception as exc:
            captured = None
            print(f"[1] Razorpay: couldn't list payments ({type(exc).__name__}); site-side checks only.")
        if captured is not None:
            ok, autopay, problems = 0, 0, Counter()
            problem_days: Counter = Counter()
            for p in captured:
                rp = await db.scalar(
                    select(RazorpayPayment).where(RazorpayPayment.razorpay_order_id == p.get("order_id"))
                ) if p.get("order_id") else None
                if rp is None:
                    if p.get("id") and await db.scalar(
                        select(func.count(PremiumAutopayCharge.id)).where(
                            PremiumAutopayCharge.razorpay_payment_id == p["id"]
                        )
                    ):
                        autopay += 1
                        continue
                    if p.get("invoice_id") or p.get("subscription_id"):
                        kind = "auto-pay payment with no charge recorded"
                    else:
                        kind = "payment for a Razorpay order this site doesn't know"
                else:
                    parent = (
                        await db.get(CartCheckout, rp.cart_checkout_id)
                        if rp.cart_checkout_id
                        else await db.get(Order, rp.order_id)
                    )
                    if parent is not None and parent.status == OrderStatus.PAID:
                        ok += 1
                        continue
                    kind = "paid at Razorpay, order not PAID on the site"
                problems[kind] += 1
                problem_days[_day(datetime.fromtimestamp(int(p.get("created_at") or 0), timezone.utc))] += 1
            print(f"[1] Razorpay captured payments: {len(captured)}; matched to a PAID order: {ok}; Premium auto-pay charges: {autopay}")
            print(f"    needing a look: {sum(problems.values())}")
            for kind, n in problems.items():
                print(f"      {n} x {kind}")
            for day, n in sorted(problem_days.items()):
                print(f"      {day}: {n}")

        # 2. Site side.
        no_enrol = (
            await db.execute(
                select(Order.paid_at).where(
                    Order.status == OrderStatus.PAID,
                    Order.payment_method == PaymentMethod.RAZORPAY,
                    Order.course_id.is_not(None),
                    Order.created_at >= since,
                    ~exists().where(Enrollment.order_id == Order.id),
                    ~exists().where(Enrollment.user_id == Order.user_id, Enrollment.course_id == Order.course_id),
                )
            )
        ).scalars().all()
        print(f"[2] Paid course orders with no enrolment: {len(no_enrol)}")
        for day, n in sorted(Counter(_day(d) for d in no_enrol if d).items()):
            print(f"      {day}: {n}")
        no_path_enrol = await db.scalar(
            select(func.count(func.distinct(Order.id)))
            .join(OrderCourse, OrderCourse.order_id == Order.id)
            .where(
                Order.status == OrderStatus.PAID,
                Order.created_at >= since,
                ~exists().where(Enrollment.user_id == Order.user_id, Enrollment.course_id == OrderCourse.course_id),
            )
        )
        print(f"    Paid career path orders missing a course: {no_path_enrol}")
        captured_not_paid = await db.scalar(
            select(func.count(RazorpayPayment.id))
            .join(Order, Order.id == RazorpayPayment.order_id)
            .where(
                RazorpayPayment.status == RazorpayPaymentStatus.CAPTURED,
                Order.status != OrderStatus.PAID,
                RazorpayPayment.created_at >= since,
            )
        )
        print(f"    Razorpay rows CAPTURED whose order isn't PAID: {captured_not_paid}")

        # 3. Checkout attempts that never reached Razorpay. Single-item orders
        # roll back on a failed create (no row is left); cart checkouts are
        # saved first, so theirs remain.
        stuck = (
            await db.execute(
                select(CartCheckout.created_at).where(
                    CartCheckout.payment_method == PaymentMethod.RAZORPAY,
                    CartCheckout.created_at >= since,
                    ~exists().where(RazorpayPayment.cart_checkout_id == CartCheckout.id),
                )
            )
        ).scalars().all()
        print(f"[3] Cart checkouts that never got a Razorpay order (no payment possible): {len(stuck)}")
        for day, n in sorted(Counter(_day(d) for d in stuck).items()):
            print(f"      {day}: {n}")
        print("=== Done. Nothing was changed.")


if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else "30"
    if not arg.isdigit() or not 1 <= int(arg) <= 365:
        sys.exit("usage: payment_reconcile_check [days, 1-365]")
    asyncio.run(main(int(arg)))
