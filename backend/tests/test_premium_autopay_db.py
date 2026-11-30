"""End-to-end tests for Premium monthly auto-pay (P7) against Postgres:
the API routes, signed Razorpay webhooks (HMAC with a test secret),
idempotency, period math with a pass, failure / cancel emails and the
expiry-reminder skip. Razorpay itself is mocked; nothing leaves the machine.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_scratch \\
        .venv/bin/python -m pytest tests/test_premium_autopay_db.py
Skipped when TEST_DATABASE_URL isn't set.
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
RUN = uuid.uuid4().hex[:8]  # payment ids are unique per run, like Razorpay's
UTC = timezone.utc


class FakeRazorpay:
    """Stands in for app.services.razorpay_client's network calls."""

    def __init__(self):
        self.plans: list[dict] = []
        self.subscriptions: list[dict] = []
        self.cancelled: list[tuple[str, bool]] = []
        self.best_effort: list[str] = []
        self.signature_ok = True

    def create_plan(self, amount_paise, currency, name):
        plan = {"id": f"plan_test{len(self.plans) + 1}_{uuid.uuid4().hex[:6]}", "amount": amount_paise}
        self.plans.append(plan)
        return plan

    def create_subscription(self, plan_id, notes=None):
        sub = {"id": f"sub_test_{uuid.uuid4().hex[:10]}", "plan_id": plan_id, "notes": notes or {}}
        self.subscriptions.append(sub)
        return sub

    def cancel_subscription(self, sub_id, cancel_at_cycle_end=False):
        self.cancelled.append((sub_id, cancel_at_cycle_end))
        return {"id": sub_id, "status": "cancelled"}

    def cancel_subscription_best_effort(self, sub_id):
        self.best_effort.append(sub_id)

    def verify_subscription_signature(self, sub_id, payment_id, signature):
        return self.signature_ok


@pytest.fixture
def env(monkeypatch):
    from app.config import get_settings
    from app.services import premium_notifications, razorpay_client

    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", "rzp_test_key")
    monkeypatch.setattr(settings, "razorpay_key_secret", "rzp_test_secret")
    monkeypatch.setattr(settings, "razorpay_webhook_secret", WEBHOOK_SECRET)
    fake = FakeRazorpay()
    for name in (
        "create_plan",
        "create_subscription",
        "cancel_subscription",
        "cancel_subscription_best_effort",
        "verify_subscription_signature",
    ):
        monkeypatch.setattr(razorpay_client, name, getattr(fake, name))
    sent: list[tuple[str, str, dict]] = []
    monkeypatch.setattr(premium_notifications, "send_premium_email", lambda key, to, ctx: sent.append((key, to, ctx)))
    return fake, sent


def signed(event: str, sub_id: str, payment: dict | None = None, **entity) -> tuple[bytes, dict]:
    payload = {"entity": "event", "event": event, "payload": {"subscription": {"entity": {"id": sub_id, **entity}}}}
    if payment is not None:
        payload["payload"]["payment"] = {"entity": payment}
    body = json.dumps(payload).encode()
    sig = hmac.new(WEBHOOK_SECRET.encode(), body, hashlib.sha256).hexdigest()
    return body, {"X-Razorpay-Signature": sig, "Content-Type": "application/json"}


async def _setup(db, emails):
    from app.core.security import create_token
    from app.models.site_features import SiteFeatures
    from app.models.subscription_plan import SubscriptionPlanDefinition
    from app.models.user import Role, User
    from sqlalchemy import select

    features = await db.scalar(select(SiteFeatures).limit(1))
    plan = await db.scalar(select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == "PREMIUM"))
    saved = (features.premium_enabled, plan.price, plan.autopay_razorpay_plan_id, plan.autopay_plan_amount)
    features.premium_enabled = True
    plan.autopay_razorpay_plan_id = None
    plan.autopay_plan_amount = None
    users = {}
    for key, role in emails.items():
        u = User(name=f"Test {key}", email=f"p7-{key}-{uuid.uuid4().hex[:8]}@example.com", role=role, phone_number="+910000000000")
        db.add(u)
        users[key] = u
    await db.commit()
    tokens = {k: create_token(u.id, u.role.value, "access", has_phone=True) for k, u in users.items()}
    return users, tokens, (*saved, [u.id for u in users.values()])


async def _cleanup(db, users, saved):
    from app.models.order import Order
    from app.models.premium_autopay import PremiumAutopayCharge
    from app.models.premium_notice import PremiumNotice
    from app.models.site_features import SiteFeatures
    from app.models.subscription import Subscription
    from app.models.subscription_plan import SubscriptionPlanDefinition
    from app.models.user import User
    from sqlalchemy import delete, select

    await db.rollback()
    ids = saved[4]
    await db.execute(delete(PremiumAutopayCharge).where(PremiumAutopayCharge.user_id.in_(ids)))
    await db.execute(delete(PremiumNotice).where(PremiumNotice.user_id.in_(ids)))
    await db.execute(delete(Order).where(Order.user_id.in_(ids)))
    await db.execute(delete(Subscription).where(Subscription.user_id.in_(ids)))
    await db.execute(delete(User).where(User.id.in_(ids)))
    features = await db.scalar(select(SiteFeatures).limit(1))
    plan = await db.scalar(select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == "PREMIUM"))
    features.premium_enabled, plan.price, plan.autopay_razorpay_plan_id, plan.autopay_plan_amount = saved[:4]
    await db.commit()


def run(coro_fn):
    async def wrapper():
        from app.database import engine

        try:
            await coro_fn()
        finally:
            await engine.dispose()

    asyncio.run(wrapper())


def test_autopay_end_to_end(env):
    fake, sent = env

    async def scenario():
        import httpx
        from sqlalchemy import func, select

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.order import Order
        from app.models.premium_autopay import PremiumAutopayCharge
        from app.models.subscription import Subscription
        from app.models.user import Role
        from app.services.premium_autopay import add_months
        from app.services.premium_notifications import _expiry_candidates

        async with AsyncSessionLocal() as db:
            users, tokens, saved = await _setup(db, {"a": Role.STUDENT, "admin": Role.ADMIN})
            try:
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    auth = {"Authorization": f"Bearer {tokens['a']}"}

                    status = (await client.get("/api/premium", headers=auth)).json()
                    assert status["autopay_available"] is True and status["autopay"] is None

                    # P7-01/02: start; the Razorpay plan is made once for the price.
                    r = await client.post("/api/premium/autopay", headers=auth)
                    assert r.status_code == 201, r.text
                    start = r.json()
                    assert start["key_id"] == "rzp_test_key" and Decimal(start["amount"]) == Decimal("399")
                    assert len(fake.plans) == 1 and fake.plans[0]["amount"] == 39900
                    assert fake.subscriptions[-1]["notes"]["kind"] == "premium_autopay"
                    sub_id = start["subscription_id"]

                    # Starting again before paying replaces the unpaid checkout, reusing the plan.
                    r = await client.post("/api/premium/autopay", headers=auth)
                    assert r.status_code == 201 and len(fake.plans) == 1
                    assert fake.best_effort == [sub_id]
                    sub_id = r.json()["subscription_id"]
                    abandoned = await db.scalar(
                        select(Subscription).where(Subscription.razorpay_subscription_id == fake.subscriptions[0]["id"])
                    )
                    assert abandoned.autopay_state == "abandoned"

                    # Bad checkout signature.
                    fake.signature_ok = False
                    verify = {"razorpay_payment_id": f"pay_first_{RUN}", "razorpay_subscription_id": sub_id, "razorpay_signature": "x"}
                    r = await client.post("/api/premium/autopay/verify", headers=auth, json=verify)
                    assert r.status_code == 400
                    fake.signature_ok = True

                    before = datetime.now(UTC)
                    r = await client.post("/api/premium/autopay/verify", headers=auth, json=verify)
                    assert r.status_code == 200, r.text
                    body = r.json()
                    assert body["active"] is True and body["autopay"]["state"] == "active", body["autopay"]
                    first_end = datetime.fromisoformat(body["autopay"]["paid_until"])
                    assert add_months(before) + timedelta(days=1) <= first_end <= add_months(datetime.now(UTC)) + timedelta(days=1)
                    assert [k for k, _, _ in sent] == ["premium_autopay_started"]

                    # Same verify again, and the webhooks for the same payment: no extra time.
                    assert (await client.post("/api/premium/autopay/verify", headers=auth, json=verify)).status_code == 200
                    for event in ("subscription.activated", "subscription.charged"):
                        data, headers = signed(event, sub_id, {"id": f"pay_first_{RUN}", "amount": 39900, "currency": "INR", "status": "captured"})
                        r = await client.post("/api/subscriptions/webhook", content=data, headers=headers)
                        assert r.json() == {"status": "duplicate"}, r.text
                    sub = await db.scalar(select(Subscription).where(Subscription.razorpay_subscription_id == sub_id))
                    await db.refresh(sub)
                    assert sub.current_period_end == first_end

                    # Signature is required.
                    data, headers = signed("subscription.charged", sub_id, {"id": f"pay_evil_{RUN}", "amount": 39900})
                    r = await client.post("/api/subscriptions/webhook", content=data, headers={**headers, "X-Razorpay-Signature": "0" * 64})
                    assert r.status_code == 400

                    # P7-03: a renewal extends a month from the paid-until date, once.
                    next_charge = int((first_end + timedelta(days=30)).timestamp())
                    data, headers = signed(
                        "subscription.charged", sub_id, {"id": f"pay_second_{RUN}", "amount": 39900, "currency": "INR", "status": "captured"},
                        charge_at=next_charge, paid_count=2,
                    )
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "duplicate"}
                    await db.refresh(sub)
                    second_end = sub.current_period_end
                    assert second_end == max(add_months(first_end), datetime.fromtimestamp(next_charge, UTC) + timedelta(days=1))
                    assert sub.autopay_next_charge_at == datetime.fromtimestamp(next_charge, UTC)
                    charges = await db.scalar(select(func.count()).select_from(PremiumAutopayCharge).where(PremiumAutopayCharge.subscription_id == sub.id))
                    orders = await db.scalar(select(func.count()).select_from(Order).where(Order.user_id == users["a"].id, Order.status == "PAID"))
                    assert charges == 2 and orders == 2
                    assert [k for k, _, _ in sent] == ["premium_autopay_started", "premium_autopay_renewed"]

                    # Unknown events are ignored with 200.
                    data, headers = signed("subscription.updated", sub_id)
                    r = await client.post("/api/subscriptions/webhook", content=data, headers=headers)
                    assert r.status_code == 200 and r.json() == {"status": "ignored"}

                    # Expiry reminders skip a member whose auto-pay is on.
                    sub.current_period_end = datetime.now(UTC) + timedelta(days=3)
                    await db.commit()
                    assert users["a"].id not in await _expiry_candidates(db, datetime.now(UTC))

                    # A failed payment: state changes, one email per billing month.
                    for event in ("subscription.pending", "subscription.halted", "subscription.halted"):
                        data, headers = signed(event, sub_id, paid_count=2)
                        assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).status_code == 200
                    await db.refresh(sub)
                    assert sub.autopay_state == "halted" and sub.status.value == "ACTIVE"
                    assert [k for k, _, _ in sent].count("premium_autopay_failed") == 1
                    # ... and now the reminders do go (renewal no longer expected).
                    assert users["a"].id in await _expiry_candidates(db, datetime.now(UTC))
                    sub.current_period_end = second_end
                    await db.commit()

                    # Razorpay retries and succeeds: active again, extended.
                    data, headers = signed("subscription.charged", sub_id, {"id": f"pay_third_{RUN}", "amount": 39900, "status": "captured"}, paid_count=3)
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}
                    await db.refresh(sub)
                    assert sub.autopay_state == "active" and sub.current_period_end == add_months(second_end)
                    third_end = sub.current_period_end

                    # Already on: a second auto-pay is refused.
                    assert (await client.post("/api/premium/autopay", headers=auth)).status_code == 409

                    # P7-04: cancel stops payments now and keeps the paid time.
                    r = await client.post("/api/premium/autopay/cancel", headers=auth)
                    assert r.status_code == 200, r.text
                    body = r.json()
                    assert body["active"] is True and body["autopay"]["state"] == "cancelled"
                    assert datetime.fromisoformat(body["autopay"]["paid_until"]) == third_end
                    assert fake.cancelled[-1] == (sub_id, False)
                    data, headers = signed("subscription.cancelled", sub_id)
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).status_code == 200
                    assert [k for k, _, _ in sent].count("premium_autopay_cancelled") == 1
                    await db.refresh(sub)
                    assert sub.status.value == "ACTIVE" and sub.current_period_end == third_end
                    assert (await client.post("/api/premium/autopay/cancel", headers=auth)).status_code == 409

                    # Admin members list shows the auto-pay.
                    admin = {"Authorization": f"Bearer {tokens['admin']}"}
                    r = await client.get("/api/admin/premium/members", headers=admin, params={"q": users["a"].email})
                    row = r.json()["items"][0]
                    assert row["period"] == "auto-pay" and row["autopay"] == "cancelled" and row["autopay_payments"] == 3
                    assert row["passes_bought"] == 0
            finally:
                await _cleanup(db, users, saved)

    run(scenario)


def test_pass_overlap_admin_cancel_and_price_change(env):
    fake, sent = env

    async def scenario():
        import httpx
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
        from app.models.subscription_plan import SubscriptionPlanDefinition
        from app.models.user import Role
        from app.services.premium_autopay import add_months

        async with AsyncSessionLocal() as db:
            users, tokens, saved = await _setup(db, {"b": Role.STUDENT, "c": Role.STUDENT, "admin": Role.ADMIN})
            try:
                pass_end = datetime.now(UTC) + timedelta(days=10)
                db.add(
                    Subscription(
                        user_id=users["b"].id, plan=SubscriptionPlan.PREMIUM, status=SubscriptionStatus.ACTIVE,
                        source=SubscriptionSource.RAZORPAY, amount=Decimal("399"), current_period_end=pass_end,
                    )
                )
                await db.commit()
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    auth = {"Authorization": f"Bearer {tokens['b']}"}
                    sub_id = (await client.post("/api/premium/autopay", headers=auth)).json()["subscription_id"]
                    # The webhook arrives before the checkout return: it grants the first month.
                    data, headers = signed("subscription.charged", sub_id, {"id": f"pay_b1_{RUN}", "amount": 39900, "status": "captured"})
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}
                    r = await client.post(
                        "/api/premium/autopay/verify", headers=auth,
                        json={"razorpay_payment_id": f"pay_b1_{RUN}", "razorpay_subscription_id": sub_id, "razorpay_signature": "s"},
                    )
                    end = datetime.fromisoformat(r.json()["autopay"]["paid_until"])
                    # Auto-pay months are added after the pass the member already had.
                    assert end == add_months(pass_end) + timedelta(days=1)
                    assert r.json()["active_until"] == r.json()["autopay"]["paid_until"]

                    # Admin: Cancel auto-pay keeps the paid time.
                    sub = await db.scalar(select(Subscription).where(Subscription.razorpay_subscription_id == sub_id))
                    admin = {"Authorization": f"Bearer {tokens['admin']}"}
                    r = await client.post(f"/api/admin/premium/members/{sub.id}/cancel-autopay", headers=admin)
                    assert r.status_code == 200, r.text
                    assert r.json()["autopay"] == "cancelled" and r.json()["status"] in ("active", "expiring")
                    assert [k for k, _, _ in sent].count("premium_autopay_cancelled") == 1

                    # A price change makes a new Razorpay plan for new sign-ups only.
                    plan = await db.scalar(select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == "PREMIUM"))
                    old_plan_id = plan.autopay_razorpay_plan_id
                    plan.price = Decimal("449")
                    await db.commit()
                    r = await client.post("/api/premium/autopay", headers={"Authorization": f"Bearer {tokens['c']}"})
                    assert r.status_code == 201 and Decimal(r.json()["amount"]) == Decimal("449")
                    await db.refresh(plan)
                    assert plan.autopay_razorpay_plan_id != old_plan_id and plan.autopay_plan_amount == Decimal("449")
                    assert len(fake.plans) == 2 and fake.subscriptions[-1]["plan_id"] == plan.autopay_razorpay_plan_id
                    # The member who signed up earlier keeps their price.
                    await db.refresh(sub)
                    assert sub.amount == Decimal("399")
            finally:
                await _cleanup(db, users, saved)

    run(scenario)


def test_autopay_hidden_without_keys(env, monkeypatch):
    from app.config import get_settings

    monkeypatch.setattr(get_settings(), "razorpay_webhook_secret", "")

    async def scenario():
        import httpx

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.user import Role

        async with AsyncSessionLocal() as db:
            users, tokens, saved = await _setup(db, {"d": Role.STUDENT})
            try:
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
                    auth = {"Authorization": f"Bearer {tokens['d']}"}
                    assert (await client.get("/api/premium", headers=auth)).json()["autopay_available"] is False
                    r = await client.post("/api/premium/autopay", headers=auth)
                    assert r.status_code == 503
            finally:
                await _cleanup(db, users, saved)

    run(scenario)
