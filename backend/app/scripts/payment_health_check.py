"""Read-only payment health check (PAY-01): why do checkouts not complete?
Changes nothing. Prints counts, categories and dates only: no names, emails,
phone numbers, amounts per person or any ids, so its output is safe in a
public Actions log.

For the last N days (default 14):
  [A] Site orders paid online (Razorpay), by kind and status, and per day.
  [B] How each PAID order was marked paid: by the browser's verify call
      (signature stored) or by the payment webhook (event stored). If no
      order was ever marked by a webhook, webhooks aren't reaching us.
  [C] Razorpay's own view of the site's orders: created (never attempted),
      attempted (a payment was tried, none succeeded) or paid.
  [D] Razorpay payments by status and method; failed ones by Razorpay's
      error source / step / reason (categories, not people). Authorized but
      never captured payments are counted separately (Razorpay refunds those).
  [E] Premium auto-pay: Razorpay subscriptions by status, local rows by state,
      charges recorded and how (checkout or webhook).
  [F] App error log rows about payments (counts by source and path).
  [G] Which methods Razorpay Checkout offers on this account (on/off flags
      from the public preferences call checkout.js makes; public key id only).

Usage: python -m app.scripts.payment_health_check [days]
"""

import asyncio
import re
import sys
from collections import Counter
from datetime import datetime, timedelta, timezone

import requests
from sqlalchemy import func, select

from app.config import get_settings
from app.database import AsyncSessionLocal
from app.models.error_log import AppErrorLog
from app.models.order import Order, PaymentMethod
from app.models.premium_autopay import PremiumAutopayCharge
from app.models.razorpay_payment import RazorpayPayment
from app.models.subscription import Subscription
from app.services import razorpay_client

IST = timezone(timedelta(hours=5, minutes=30))
PAGE = 100


def _day(dt: datetime) -> str:
    return dt.astimezone(IST).strftime("%d %b")


def _kind(o: Order) -> str:
    if o.premium_days:
        return "premium pass"
    if o.mock_test_pack_id:
        return "mock-test pack"
    if o.course_id:
        return "course"
    if o.classroom_id:
        return "classroom"
    return "other"


def _all(fetch, since: datetime, until: datetime) -> list[dict]:
    out: list[dict] = []
    skip = 0
    while True:
        page = fetch({"from": int(since.timestamp()), "to": int(until.timestamp()), "count": PAGE, "skip": skip})
        items = (page or {}).get("items") or []
        out += items
        if len(items) < PAGE:
            return out
        skip += PAGE


def _print_counter(title: str, c: Counter, indent: str = "    ") -> None:
    print(f"{indent}{title}")
    if not c:
        print(f"{indent}  (none)")
    for key, n in sorted(c.items(), key=lambda kv: (-kv[1], str(kv[0]))):
        print(f"{indent}  {n:4d}  {key}")


async def main(days: int) -> None:
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=days)
    print(f"=== Payment health check, last {days} days ({_day(since)} to {_day(now)}, India time). Read-only.")
    client = razorpay_client.get_client()

    async with AsyncSessionLocal() as db:
        orders = (
            await db.scalars(
                select(Order).where(Order.payment_method == PaymentMethod.RAZORPAY, Order.created_at >= since)
            )
        ).all()
        # [A]
        by_kind = Counter((_kind(o), o.status.value) for o in orders)
        print(f"[A] Site orders paid online (Razorpay): {len(orders)}")
        _print_counter("by kind and status:", Counter({f"{k} / {s}": n for (k, s), n in by_kind.items()}))
        per_day: dict = {}
        for o in orders:
            per_day.setdefault(o.created_at.astimezone(IST).date(), Counter())[o.status.value] += 1
        print("    per day (created: status counts):")
        for d in sorted(per_day):
            print(f"      {d:%d %b}: " + ", ".join(f"{s} {n}" for s, n in sorted(per_day[d].items())))
        users = len({o.user_id for o in orders})
        payers = len({o.user_id for o in orders if o.status.value == "PAID"})
        print(f"    distinct learners who started a checkout: {users}; who paid at least once: {payers}")

        # [B]
        rp_rows = (
            await db.scalars(select(RazorpayPayment).where(RazorpayPayment.created_at >= since))
        ).all()
        order_by_id = {o.id: o for o in orders}
        marked = Counter()
        for rp in rp_rows:
            o = order_by_id.get(rp.order_id)
            if o is None or o.status.value != "PAID":
                continue
            payload = rp.raw_payload if isinstance(rp.raw_payload, dict) else {}
            if payload.get("event"):
                marked["by the payment webhook"] += 1
            elif rp.razorpay_signature:
                marked["by the browser's verify call"] += 1
            else:
                marked["unclear (neither stored)"] += 1
        print("[B] How PAID orders in this window were marked paid")
        _print_counter("", marked)
        ever = Counter()
        for (payload,) in (await db.execute(select(RazorpayPayment.raw_payload))).all():
            if isinstance(payload, dict) and payload.get("event"):
                ever[str(payload.get("event"))] += 1
        _print_counter("rows ever written by a payment webhook, all time, by event:", ever)

        # [C] Razorpay's view of our orders.
        ours = {rp.razorpay_order_id: rp for rp in rp_rows}
        try:
            rz_orders = await asyncio.to_thread(_all, client.order.all, since - timedelta(hours=1), now)
        except Exception as exc:
            rz_orders = None
            print(f"[C] Razorpay: couldn't list orders ({type(exc).__name__})")
        if rz_orders is not None:
            c = Counter()
            attempts = Counter()
            for ro in rz_orders:
                rp = ours.get(ro.get("id"))
                if rp is None:
                    c[("not from this site's order table", ro.get("status"))] += 1
                    continue
                o = order_by_id.get(rp.order_id)
                kind = _kind(o) if o else ("cart" if rp.cart_checkout_id else "other")
                c[(kind, ro.get("status"))] += 1
                if ro.get("status") == "attempted":
                    attempts[min(int(ro.get("attempts") or 0), 5)] += 1
            print(f"[C] Razorpay orders in the window: {len(rz_orders)} (created = window never paid or tried; attempted = tried, not paid)")
            _print_counter("by kind and Razorpay status:", Counter({f"{k} / {s}": n for (k, s), n in c.items()}))
            _print_counter("attempted orders by number of attempts (5 = 5+):", attempts)

        # [D] Razorpay payments.
        try:
            payments = await asyncio.to_thread(_all, client.payment.all, since, now)
        except Exception as exc:
            payments = None
            print(f"[D] Razorpay: couldn't list payments ({type(exc).__name__})")
        if payments is not None:
            print(f"[D] Razorpay payments in the window: {len(payments)}")
            _print_counter("by status and method:", Counter(f"{p.get('status')} / {p.get('method')}" for p in payments))
            failed = [p for p in payments if p.get("status") == "failed"]
            _print_counter(
                "failed, by error source / step / reason:",
                Counter(f"{p.get('error_source')} / {p.get('error_step')} / {p.get('error_reason')}" for p in failed),
            )
            _print_counter("failed, by error code:", Counter(str(p.get("error_code")) for p in failed))
            _print_counter(
                "failed, by method and kind of order:",
                Counter(
                    f"{p.get('method')} / {'subscription' if p.get('invoice_id') or p.get('subscription_id') else ('this site' if p.get('order_id') in ours else 'other')}"
                    for p in failed
                ),
            )
            stuck = [p for p in payments if p.get("status") == "authorized"]
            print(f"    authorized but not captured (Razorpay auto-refunds these): {len(stuck)}")
            pd: dict = {}
            for p in payments:
                d = datetime.fromtimestamp(int(p.get("created_at") or 0), timezone.utc).astimezone(IST).date()
                pd.setdefault(d, Counter())[str(p.get("status"))] += 1
            print("    per day:")
            for d in sorted(pd):
                print(f"      {d:%d %b}: " + ", ".join(f"{s} {n}" for s, n in sorted(pd[d].items())))

        # [E] Auto-pay.
        try:
            subs = await asyncio.to_thread(_all, client.subscription.all, since, now)
            _print_counter(f"[E] Razorpay subscriptions created in the window: {len(subs)}, by status:", Counter(str(s.get("status")) for s in subs), indent="")
        except Exception as exc:
            print(f"[E] Razorpay: couldn't list subscriptions ({type(exc).__name__})")
        states = (
            await db.execute(
                select(Subscription.autopay_state, func.count())
                .where(Subscription.autopay_state.is_not(None), Subscription.created_at >= since)
                .group_by(Subscription.autopay_state)
            )
        ).all()
        _print_counter("site auto-pay rows created in the window, by state:", Counter({str(s): n for s, n in states}))
        charges = (
            await db.execute(
                select(PremiumAutopayCharge.source, func.count()).group_by(PremiumAutopayCharge.source)
            )
        ).all()
        _print_counter("auto-pay charges recorded, all time, by how:", Counter({str(s): n for s, n in charges}))

        # [F] Error log.
        rows = (
            await db.execute(
                select(AppErrorLog.source, AppErrorLog.error_type, AppErrorLog.method, AppErrorLog.path, func.count())
                .where(AppErrorLog.created_at >= since)
                .group_by(AppErrorLog.source, AppErrorLog.error_type, AppErrorLog.method, AppErrorLog.path)
            )
        ).all()
        pay = Counter()
        for source, etype, method, path, n in rows:
            # Only request paths (source http / razorpay, from the URL) are
            # printed; other sources put free text such as an email address
            # in `path`, so for them only source and error type are shown.
            if source not in ("http", "razorpay"):
                if source == "premium_autopay":
                    pay[f"{source} | {etype}"] += n
                continue
            text = f"{source} {path or ''}".lower()
            if any(w in text for w in ("razorpay", "order", "payment", "premium", "autopay", "webhook", "cart", "mock")):
                # Ids in a request path are replaced, so no order or payment id is printed.
                safe = re.sub(r"\S+@\S+", "{email}", (path or "").split(": ")[0])
                safe = re.sub(r"[0-9a-fA-F-]{8,}|\d+", "{id}", safe)
                pay[f"{source} | {etype} | {method or ''} {safe}"] += n
        _print_counter("[F] Error log rows about payments in the window:", pay, indent="")
    # [G] Which methods Razorpay Checkout offers on this account. The same
    # public "preferences" call checkout.js makes in every buyer's browser
    # (only the public key id is sent). Only on/off flags are printed.
    try:
        resp = await asyncio.to_thread(
            requests.get,
            "https://api.razorpay.com/v1/preferences",
            params={"key_id": get_settings().razorpay_key_id, "currency": "INR"},
            timeout=(4, 8),
        )
        methods = (resp.json() or {}).get("methods") or {}
        flags = _flags(methods)
        print(f"[G] Checkout methods enabled on the account (HTTP {resp.status_code}):")
        for key in sorted(flags):
            print(f"      {key}: {flags[key]}")
    except Exception as exc:
        print(f"[G] couldn't read checkout preferences ({type(exc).__name__})")
    print("=== Done. Nothing was changed.")


def _flags(node, prefix: str = "") -> dict[str, bool]:
    """Booleans only (method on/off), nested keys joined with dots; bank or
    wallet code lists are summarised as a count."""
    out: dict[str, bool | int] = {}
    if isinstance(node, dict):
        for k, v in node.items():
            key = f"{prefix}{k}"
            if isinstance(v, bool):
                out[key] = v
            elif isinstance(v, dict) and len(prefix.split(".")) < 3:
                if all(isinstance(x, str) for x in v.values()):
                    out[key + " (count)"] = len(v)
                else:
                    out.update(_flags(v, key + "."))
            elif isinstance(v, list):
                out[key + " (count)"] = len(v)
    return out


if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else "14"
    if not arg.isdigit() or not 1 <= int(arg) <= 90:
        sys.exit("usage: payment_health_check [days, 1-90]")
    asyncio.run(main(int(arg)))
