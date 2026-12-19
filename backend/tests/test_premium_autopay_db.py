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
        self.signature_ok = True
        self.cancel_fails = False  # Razorpay refuses cancels (and says the subscription is still live)

    def create_plan(self, amount_paise, currency, name):
        plan = {"id": f"plan_test{len(self.plans) + 1}_{uuid.uuid4().hex[:6]}", "amount": amount_paise}
        self.plans.append(plan)
        return plan

    def create_subscription(self, plan_id, notes=None, expire_by=None):
        sub = {"id": f"sub_test_{uuid.uuid4().hex[:10]}", "plan_id": plan_id, "notes": notes or {}, "expire_by": expire_by}
        self.subscriptions.append(sub)
        return sub

    def cancel_subscription(self, sub_id, cancel_at_cycle_end=False):
        if self.cancel_fails:
            raise RuntimeError("razorpay: bad request")
        self.cancelled.append((sub_id, cancel_at_cycle_end))
        return {"id": sub_id, "status": "cancelled"}

    fetch_override = None  # what fetch_subscription returns, when set

    def fetch_subscription(self, sub_id):
        if self.fetch_override is not None:
            return {"id": sub_id, **self.fetch_override}
        return {"id": sub_id, "status": "active" if self.cancel_fails else "cancelled"}

    def verify_subscription_signature(self, sub_id, payment_id, signature):
        return self.signature_ok


@pytest.fixture
def env(monkeypatch):
    from app.config import get_settings
    from app.services import error_log, premium_notifications, razorpay_client

    settings = get_settings()
    monkeypatch.setattr(settings, "razorpay_key_id", "rzp_test_key")
    monkeypatch.setattr(settings, "razorpay_key_secret", "rzp_test_secret")
    monkeypatch.setattr(settings, "razorpay_webhook_secret", WEBHOOK_SECRET)
    fake = FakeRazorpay()
    for name in (
        "create_plan",
        "create_subscription",
        "cancel_subscription",
        "fetch_subscription",
        "verify_subscription_signature",
    ):
        monkeypatch.setattr(razorpay_client, name, getattr(fake, name))
    sent: list[tuple[str, str, dict]] = []
    monkeypatch.setattr(premium_notifications, "send_premium_email", lambda key, to, ctx: sent.append((key, to, ctx)))
    errors: list[tuple[str, str]] = []

    async def fake_record_error(exc, *, source, method="", path="", route=None):
        errors.append((method, str(exc)))

    monkeypatch.setattr(error_log, "record_error", fake_record_error)
    fake.errors = errors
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

    # A freshly migrated database has neither row: make them (removed again in _cleanup).
    made = []
    features = await db.scalar(select(SiteFeatures).limit(1))
    if features is None:
        features = SiteFeatures(
            live_training_enabled=False, subscriptions_enabled=False, all_courses_free=True,
            lesson_discussions_enabled=True, premium_enabled=False,
        )
        db.add(features)
        made.append("features")
    plan = await db.scalar(select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == "PREMIUM"))
    if plan is None:
        plan = SubscriptionPlanDefinition(
            plan="PREMIUM", name="Premium", price=Decimal("399"), yearly_price=Decimal("1999"),
            currency="INR", features=[], feature_flags={},
        )
        db.add(plan)
        made.append("plan")
    await db.flush()
    saved = (features.premium_enabled, plan.price, plan.autopay_razorpay_plan_id, plan.autopay_plan_amount)
    features.premium_enabled = True
    plan.price = Decimal("399")  # the amounts below; a migrated database already has a PREMIUM plan at another price
    plan.autopay_razorpay_plan_id = None
    plan.autopay_plan_amount = None
    users = {}
    for key, role in emails.items():
        u = User(name=f"Test {key}", email=f"p7-{key}-{uuid.uuid4().hex[:8]}@example.com", role=role, phone_number="+910000000000")
        db.add(u)
        users[key] = u
    await db.commit()
    tokens = {k: create_token(u.id, u.role.value, "access", has_phone=True) for k, u in users.items()}
    return users, tokens, (*saved, [u.id for u in users.values()], made)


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
    if "features" in saved[5]:
        await db.delete(features)
    if "plan" in saved[5]:
        await db.delete(plan)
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
                    assert fake.cancelled == [(sub_id, False)]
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

                    # A late "pending" about the month just paid (paid_count 1 < 2 charges) is ignored.
                    data, headers = signed("subscription.pending", sub_id, paid_count=1)
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "stale"}
                    await db.refresh(sub)
                    assert sub.autopay_state == "active"
                    assert "premium_autopay_failed" not in [k for k, _, _ in sent]

                    # A failed payment: state changes, one email per billing month.
                    for event in ("subscription.pending", "subscription.halted", "subscription.halted"):
                        data, headers = signed(event, sub_id, paid_count=2)
                        assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).status_code == 200
                    await db.refresh(sub)
                    assert sub.autopay_state == "halted" and sub.status.value == "ACTIVE"
                    assert [k for k, _, _ in sent].count("premium_autopay_failed") == 1
                    failed_ctx = next(c for k, _, c in sent if k == "premium_autopay_failed")
                    assert "try again" in failed_ctx["retry_line"]  # pending wording (halted says it stopped)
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


def test_one_mandate_per_learner(env):
    """Review fixes: strict replace, concurrent starts, a paid second mandate,
    cancel-all, halted replacement not counted as a cancellation, and a
    duplicate event still refreshing the next charge date."""
    fake, sent = env

    async def scenario():
        import httpx
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.subscription import Subscription
        from app.models.user import Role
        from app.services.premium_autopay import autopay_counts_between

        async with AsyncSessionLocal() as db:
            users, tokens, saved = await _setup(db, {"e": Role.STUDENT, "f": Role.STUDENT})
            uid = users["e"].id
            try:
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    auth = {"Authorization": f"Bearer {tokens['e']}"}

                    async def rows():
                        db.expire_all()
                        return {
                            s.razorpay_subscription_id: s
                            for s in await db.scalars(select(Subscription).where(Subscription.user_id == uid))
                        }

                    # Two starts at once (double click / two tabs): serialised, one checkout left open.
                    r1, r2 = await asyncio.gather(
                        client.post("/api/premium/autopay", headers=auth), client.post("/api/premium/autopay", headers=auth)
                    )
                    assert r1.status_code == r2.status_code == 201
                    states = sorted(s.autopay_state for s in (await rows()).values())
                    assert states == ["abandoned", "created"], states
                    live_id = next(k for k, s in (await rows()).items() if s.autopay_state == "created")

                    # Razorpay won't confirm the old checkout is cancelled: nothing new is started.
                    fake.cancel_fails = True
                    before = len(fake.subscriptions)
                    r = await client.post("/api/premium/autopay", headers=auth)
                    assert r.status_code == 502 and "didn't start a new one" in r.json()["detail"]
                    assert len(fake.subscriptions) == before and (await rows())[live_id].autopay_state == "created"
                    fake.cancel_fails = False

                    # Pay the open checkout: auto-pay on.
                    data, headers = signed("subscription.charged", live_id, {"id": f"pay_e1_{RUN}", "amount": 39900, "status": "captured"}, charge_at=1900000000)
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}

                    # The abandoned checkout gets paid anyway (another tab): kept month, cancelled at Razorpay, logged.
                    abandoned_id = next(k for k, s in (await rows()).items() if s.autopay_state == "abandoned")
                    fake.cancelled.clear()
                    data, headers = signed("subscription.charged", abandoned_id, {"id": f"pay_e2_{RUN}", "amount": 39900, "status": "captured"})
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}
                    current = await rows()
                    assert current[abandoned_id].autopay_state == "replaced" and current[abandoned_id].status.value == "ACTIVE"
                    assert current[live_id].autopay_state == "active"
                    assert (abandoned_id, False) in fake.cancelled
                    assert any(m == "second_mandate" and "refund" in msg for m, msg in fake.errors)

                    # Duplicate charged event still refreshes the next debit date.
                    data, headers = signed("subscription.charged", live_id, {"id": f"pay_e1_{RUN}", "amount": 39900, "status": "captured"}, charge_at=1900086400)
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "duplicate"}
                    assert (await rows())[live_id].autopay_next_charge_at == datetime.fromtimestamp(1900086400, UTC)

                    # Halted, then turned on again (payment-method switch): the halted one is "replaced",
                    # not counted as a cancellation, and the new checkout carries its paid time.
                    data, headers = signed("subscription.halted", live_id, paid_count=1)
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}
                    halted_ctx = [c for k, _, c in sent if k == "premium_autopay_failed"][-1]
                    assert "stopped trying" in halted_ctx["retry_line"]
                    t0 = datetime.now(UTC) - timedelta(minutes=1)
                    r = await client.post("/api/premium/autopay", headers=auth)
                    assert r.status_code == 201
                    assert (await rows())[live_id].autopay_state == "replaced"
                    counts = await autopay_counts_between(db, t0, datetime.now(UTC) + timedelta(minutes=1))
                    assert counts["cancelled"] == 0

                    # Cancel stops every mandate the learner has (two forced live here).
                    new_id = r.json()["subscription_id"]
                    data, headers = signed("subscription.charged", new_id, {"id": f"pay_e3_{RUN}", "amount": 39900, "status": "captured"})
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).status_code == 200
                    current = await rows()
                    current[abandoned_id].autopay_state = "active"  # pretend its Razorpay cancel had failed
                    await db.commit()
                    fake.cancelled.clear()
                    r = await client.post("/api/premium/autopay/cancel", headers=auth)
                    assert r.status_code == 200, r.text
                    assert {sid for sid, _ in fake.cancelled} == {new_id, abandoned_id}
                    current = await rows()
                    assert current[new_id].autopay_state == current[abandoned_id].autopay_state == "cancelled"
                    assert (await client.post("/api/premium/autopay/cancel", headers=auth)).status_code == 409

                    # Razorpay down while cancelling: clean 502, nothing marked cancelled.
                    auth_f = {"Authorization": f"Bearer {tokens['f']}"}
                    f_id = (await client.post("/api/premium/autopay", headers=auth_f)).json()["subscription_id"]
                    data, headers = signed("subscription.charged", f_id, {"id": f"pay_f1_{RUN}", "amount": 39900, "status": "captured"})
                    await client.post("/api/subscriptions/webhook", content=data, headers=headers)
                    fake.cancel_fails = True
                    r = await client.post("/api/premium/autopay/cancel", headers=auth_f)
                    assert r.status_code == 502 and "Razorpay" in r.json()["detail"]
                    db.expire_all()
                    f_sub = await db.scalar(select(Subscription).where(Subscription.razorpay_subscription_id == f_id))
                    assert f_sub.autopay_state == "active"
                    fake.cancel_fails = False
            finally:
                await _cleanup(db, users, saved)

    run(scenario)


def test_unpaid_checkout_expiry_and_stuck_second_mandate(env):
    """Re-review: checkouts carry expire_by (1 hour); an unpaid checkout Razorpay
    won't cancel but can't charge (created, paid_count 0, expire_by within the
    hour) is replaceable; a paid second mandate whose cancel failed stays
    visible and cancellable."""
    fake, sent = env

    async def scenario():
        import httpx
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.subscription import Subscription
        from app.models.user import Role

        async with AsyncSessionLocal() as db:
            users, tokens, saved = await _setup(db, {"g": Role.STUDENT})
            uid = users["g"].id
            try:
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
                    auth = {"Authorization": f"Bearer {tokens['g']}"}

                    async def rows():
                        db.expire_all()
                        return {
                            s.razorpay_subscription_id: s
                            for s in await db.scalars(select(Subscription).where(Subscription.user_id == uid))
                        }

                    before = datetime.now(UTC)
                    first_id = (await client.post("/api/premium/autopay", headers=auth)).json()["subscription_id"]
                    expire_by = fake.subscriptions[-1]["expire_by"]
                    assert before + timedelta(minutes=59) <= datetime.fromtimestamp(expire_by, UTC) <= datetime.now(UTC) + timedelta(hours=1)

                    # Razorpay refuses the cancel; the checkout is unpaid and lapses within the hour: replaced.
                    fake.cancel_fails = True
                    fake.fetch_override = {"status": "created", "paid_count": 0, "expire_by": expire_by}
                    r = await client.post("/api/premium/autopay", headers=auth)
                    assert r.status_code == 201, r.text
                    assert (await rows())[first_id].autopay_state == "abandoned"
                    second_id = r.json()["subscription_id"]

                    # ... but not one that's been paid for, or whose window is far off.
                    for override in (
                        {"status": "created", "paid_count": 1, "expire_by": expire_by},
                        {"status": "created", "paid_count": 0, "expire_by": int((datetime.now(UTC) + timedelta(days=2)).timestamp())},
                        {"status": "authenticated", "paid_count": 0, "expire_by": expire_by},
                    ):
                        fake.fetch_override = override
                        assert (await client.post("/api/premium/autopay", headers=auth)).status_code == 502
                        assert (await rows())[second_id].autopay_state == "created"
                    fake.cancel_fails = False
                    fake.fetch_override = None

                    # The second checkout is paid: auto-pay on. Then the first one gets paid too and
                    # Razorpay won't cancel it: it stays a paid "abandoned" row with a live mandate...
                    data, headers = signed("subscription.charged", second_id, {"id": f"pay_g1_{RUN}", "amount": 39900, "status": "captured"})
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}
                    fake.cancel_fails = True
                    data, headers = signed("subscription.charged", first_id, {"id": f"pay_g2_{RUN}", "amount": 39900, "status": "captured"})
                    assert (await client.post("/api/subscriptions/webhook", content=data, headers=headers)).json() == {"status": "ok"}
                    current = await rows()
                    assert current[first_id].autopay_state == "abandoned" and current[first_id].status.value == "ACTIVE"
                    assert any(m == "second_mandate" and "COULD NOT" in msg for m, msg in fake.errors)
                    fake.cancel_fails = False

                    # ... which blocks a new start and is cancelled along with the other one.
                    assert (await client.post("/api/premium/autopay", headers=auth)).status_code == 409
                    fake.cancelled.clear()
                    r = await client.post("/api/premium/autopay/cancel", headers=auth)
                    assert r.status_code == 200, r.text
                    assert {sid for sid, _ in fake.cancelled} == {first_id, second_id}
                    current = await rows()
                    assert current[first_id].autopay_state == current[second_id].autopay_state == "cancelled"
            finally:
                await _cleanup(db, users, saved)

    run(scenario)
