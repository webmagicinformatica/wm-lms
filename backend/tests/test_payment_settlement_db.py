"""PAY-01: one-time Razorpay orders are marked PAID and fulfilled exactly once,
whether the browser's verify call, the payment webhook or the reconcile loop
gets there first; the loop settles only recent orders Razorpay reports as
captured for the right amount. Razorpay is mocked; nothing leaves the machine.

Needs a disposable, migrated database (never the real one); skipped when
TEST_DATABASE_URL isn't set.
"""

import asyncio
import hashlib
import hmac
import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

WEBHOOK_SECRET = "test-webhook-secret"
UTC = timezone.utc


@pytest.fixture
def env(monkeypatch):
    from app.config import get_settings
    from app.services import enrollment, payment_settlement

    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", "rzp_test_key")
    monkeypatch.setattr(settings, "razorpay_key_secret", "rzp_test_secret")
    monkeypatch.setattr(settings, "razorpay_webhook_secret", WEBHOOK_SECRET)
    fulfilled: list = []

    async def fake_fulfill(db, order):
        await asyncio.sleep(0.05)  # widen any race window
        fulfilled.append(order.id)

    monkeypatch.setattr(enrollment, "fulfill_order", fake_fulfill)
    captured: dict[str, dict] = {}  # razorpay order id -> captured payment
    monkeypatch.setattr(payment_settlement, "_captured_payment", lambda rz_id, amount: (
        captured[rz_id] if rz_id in captured and captured[rz_id]["amount"] == amount else None
    ))
    return fulfilled, captured


def run(coro_fn):
    async def wrapper():
        from app.database import engine

        try:
            await coro_fn()
        finally:
            await engine.dispose()

    asyncio.run(wrapper())


async def _user(db):
    from app.models.user import Role, User

    u = User(name="Pay test", email=f"pay-{uuid.uuid4().hex[:8]}@example.com", role=Role.STUDENT, phone_number="+910000000000")
    db.add(u)
    await db.commit()
    return u


async def _order(db, user, *, age=timedelta(minutes=10), amount="149.00"):
    from app.models.order import Order, OrderStatus, PaymentMethod
    from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus

    o = Order(
        user_id=user.id, amount=Decimal(amount), currency="INR", status=OrderStatus.CREATED,
        payment_method=PaymentMethod.RAZORPAY, created_at=datetime.now(UTC) - age,
    )
    db.add(o)
    await db.flush()
    rp = RazorpayPayment(order_id=o.id, razorpay_order_id=f"order_t{uuid.uuid4().hex[:12]}", status=RazorpayPaymentStatus.CREATED)
    db.add(rp)
    await db.commit()
    return o, rp


async def _cleanup(db, user_id):
    from sqlalchemy import delete, select

    from app.models.order import Order
    from app.models.razorpay_payment import RazorpayPayment
    from app.models.user import User

    await db.rollback()
    ids = select(Order.id).where(Order.user_id == user_id)
    await db.execute(delete(RazorpayPayment).where(RazorpayPayment.order_id.in_(ids)))
    await db.execute(delete(Order).where(Order.user_id == user_id))
    await db.execute(delete(User).where(User.id == user_id))
    await db.commit()


def test_concurrent_settles_fulfil_once(env):
    fulfilled, _ = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.order import Order, OrderStatus
        from app.models.razorpay_payment import RazorpayPayment
        from app.services.payment_settlement import settle_order

        async with AsyncSessionLocal() as db:
            user = await _user(db)
            uid = user.id
            try:
                order, rp = await _order(db, user)

                async def one(tag):
                    async with AsyncSessionLocal() as s:
                        o = await s.get(Order, order.id)
                        r = await s.get(RazorpayPayment, rp.id)
                        return await settle_order(s, o, r, payment_id=f"pay_{tag}")

                results = await asyncio.gather(one("a"), one("b"), one("c"))
                assert sorted(results) == [False, False, True]
                assert fulfilled == [order.id]
                await db.refresh(order)
                assert order.status == OrderStatus.PAID and order.paid_at is not None
            finally:
                await _cleanup(db, uid)

    run(scenario)


def test_reconcile_settles_only_recent_captured_right_amount(env):
    fulfilled, captured = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.order import OrderStatus
        from app.services.payment_settlement import reconcile_recent_orders

        async with AsyncSessionLocal() as db:
            user = await _user(db)
            uid = user.id
            try:
                paid, rp_paid = await _order(db, user)  # 10 min old, captured
                wrong, rp_wrong = await _order(db, user)  # captured, other amount
                old, rp_old = await _order(db, user, age=timedelta(days=3))  # outside the 48 h window
                fresh, rp_fresh = await _order(db, user, age=timedelta(minutes=1))  # left to browser/webhook
                unpaid, _ = await _order(db, user)  # nothing at Razorpay
                captured[rp_paid.razorpay_order_id] = {"id": "pay_ok", "amount": 14900}
                captured[rp_wrong.razorpay_order_id] = {"id": "pay_x", "amount": 100}
                captured[rp_old.razorpay_order_id] = {"id": "pay_old", "amount": 14900}
                captured[rp_fresh.razorpay_order_id] = {"id": "pay_new", "amount": 14900}

                assert await reconcile_recent_orders(db) == 1
                assert fulfilled == [paid.id]
                for o, want in ((paid, OrderStatus.PAID), (wrong, OrderStatus.CREATED), (old, OrderStatus.CREATED),
                                (fresh, OrderStatus.CREATED), (unpaid, OrderStatus.CREATED)):
                    await db.refresh(o)
                    assert o.status == want
                await db.refresh(rp_paid)
                assert rp_paid.razorpay_payment_id == "pay_ok"
                assert rp_paid.raw_payload["reconciled_payment"]["id"] == "pay_ok"
                # A second pass changes nothing.
                assert await reconcile_recent_orders(db) == 0
                assert fulfilled == [paid.id]
            finally:
                await _cleanup(db, uid)

    run(scenario)


def test_webhook_then_verify_fulfils_once(env, monkeypatch):
    fulfilled, _ = env

    async def scenario():
        import httpx

        from app.api.routes import payments
        from app.core.security import create_token
        from app.database import AsyncSessionLocal
        from app.main import app

        monkeypatch.setattr(payments, "verify_payment_signature", lambda *a: True)
        async with AsyncSessionLocal() as db:
            user = await _user(db)
            uid = user.id
            try:
                order, rp = await _order(db, user)
                token = create_token(user.id, user.role.value, "access", has_phone=True)
                body = json.dumps({
                    "event": "payment.captured",
                    "payload": {"payment": {"entity": {"id": "pay_w1", "order_id": rp.razorpay_order_id}}},
                }).encode()
                sig = hmac.new(WEBHOOK_SECRET.encode(), body, hashlib.sha256).hexdigest()
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    r = await client.post("/api/payments/webhook", content=body,
                                          headers={"X-Razorpay-Signature": sig, "Content-Type": "application/json"})
                    assert r.status_code == 200
                    r = await client.post(
                        f"/api/orders/{order.id}/verify",
                        json={"razorpay_order_id": rp.razorpay_order_id, "razorpay_payment_id": "pay_w1", "razorpay_signature": "s"},
                        headers={"Authorization": f"Bearer {token}"},
                    )
                    assert r.status_code == 200, r.text
                    assert r.json()["status"] == "paid"
                assert fulfilled == [order.id]
            finally:
                await _cleanup(db, uid)

    run(scenario)


def test_failed_fulfilment_rolls_back_and_batch_goes_on(env, monkeypatch):
    fulfilled, captured = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.order import OrderStatus
        from app.services import enrollment, error_log
        from app.services.payment_settlement import reconcile_recent_orders

        async with AsyncSessionLocal() as db:
            user = await _user(db)
            uid = user.id
            try:
                bad, rp_bad = await _order(db, user, age=timedelta(minutes=30))
                good, rp_good = await _order(db, user, age=timedelta(minutes=20))
                captured[rp_bad.razorpay_order_id] = {"id": "pay_bad", "amount": 14900}
                captured[rp_good.razorpay_order_id] = {"id": "pay_good", "amount": 14900}
                bad_id, good_id = bad.id, good.id

                async def flaky_fulfill(s, order):
                    if order.id == bad_id:
                        raise RuntimeError("enrolment broke")
                    fulfilled.append(order.id)

                errors = []

                async def fake_record_error(exc, **kw):
                    errors.append(str(exc))

                monkeypatch.setattr(enrollment, "fulfill_order", flaky_fulfill)
                monkeypatch.setattr(error_log, "record_error", fake_record_error)

                assert await reconcile_recent_orders(db) == 1
                assert fulfilled == [good_id]
                assert errors == ["enrolment broke"]
                await db.refresh(bad)
                await db.refresh(good)
                # Not left PAID with nothing granted: the next pass tries again.
                assert bad.status == OrderStatus.CREATED
                assert good.status == OrderStatus.PAID
            finally:
                await _cleanup(db, uid)

    run(scenario)


def test_captured_payment_skips_refunds_and_other_amounts(monkeypatch):
    from app.services import payment_settlement, razorpay_client

    items = [
        {"id": "p1", "status": "failed", "amount": 14900},
        {"id": "p2", "status": "captured", "amount": 14900, "refund_status": "partial"},
        {"id": "p3", "status": "captured", "amount": 100},
    ]

    class Client:
        class order:
            @staticmethod
            def payments(_id):
                return {"items": items}

    monkeypatch.setattr(razorpay_client, "get_client", lambda: Client)
    assert payment_settlement._captured_payment("order_x", 14900) is None
    items.append({"id": "p4", "status": "captured", "amount": 14900, "refund_status": None})
    assert payment_settlement._captured_payment("order_x", 14900)["id"] == "p4"


def test_cancelled_order_never_flips(env):
    fulfilled, captured = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.order import OrderStatus
        from app.services.payment_settlement import settle_order

        async with AsyncSessionLocal() as db:
            user = await _user(db)
            uid = user.id
            try:
                order, rp = await _order(db, user)
                order.status = OrderStatus.CANCELLED
                await db.commit()
                assert await settle_order(db, order, rp, payment_id="pay_c") is False
                await db.refresh(order)
                assert order.status == OrderStatus.CANCELLED
                assert fulfilled == []
            finally:
                await _cleanup(db, uid)

    run(scenario)


def test_lookup_failures_stop_the_pass(env, monkeypatch):
    fulfilled, captured = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.services import payment_settlement

        calls = []

        def down(rz_id, amount):
            calls.append(rz_id)
            raise RuntimeError("razorpay down")

        monkeypatch.setattr(payment_settlement, "_captured_payment", down)
        async with AsyncSessionLocal() as db:
            user = await _user(db)
            uid = user.id
            try:
                for _ in range(5):
                    await _order(db, user)
                assert await payment_settlement.reconcile_recent_orders(db) == 0
                assert len(calls) == payment_settlement.RECONCILE_MAX_LOOKUP_FAILURES
            finally:
                await _cleanup(db, uid)

    run(scenario)
