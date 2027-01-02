"""CP-01: buying a whole career path once. Price minus what was paid for its
courses, one order that grants every course, ₹0 claims, and cancelling after a
refund. Razorpay is mocked; nothing leaves the machine.

Needs a disposable, migrated database (never the real one); skipped when
TEST_DATABASE_URL isn't set.
"""

import asyncio
import hashlib
import hmac
import json
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.services.path_purchase import split_amount

D = Decimal
needs_db = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")
WEBHOOK_SECRET = "test-webhook-secret"


def test_split_adds_up():
    assert split_amount(D("799"), [D(75), D(149), D(99)]) == [D("185.52"), D("368.57"), D("244.91")]
    assert sum(split_amount(D("100"), [D(1)] * 3)) == D(100)
    assert split_amount(D("10"), [D(0), D(0)]) == [D(5), D(5)]
    assert split_amount(D("0"), [D(5)]) == [D(0)]
    assert split_amount(D("10"), []) == []


class World:
    """A learner, a ₹300 career track of 3 open courses (100 / 150 / 250) and 1 coming soon."""

    def __init__(self, db, client, mails):
        self.db, self.client, self.mails = db, client, mails

    async def user(self, role="STUDENT"):
        from app.core.security import create_token
        from app.models.user import Role, User

        u = User(name="Path test", email=f"path-{uuid.uuid4().hex[:8]}@example.com", role=Role(role), phone_number="+910000000000")
        self.db.add(u)
        await self.db.commit()
        return u.id, {"Authorization": f"Bearer {create_token(u.id, role, 'access', has_phone=True)}"}

    async def course(self, price, status="PUBLISHED"):
        from app.models.course import Course, CourseStatus

        tag = uuid.uuid4().hex[:10]
        c = Course(title=f"C {tag}", slug=f"c-{tag}", price=D(price), currency="INR",
                   status=CourseStatus(status), instructor_id=self.teacher)
        self.db.add(c)
        await self.db.commit()
        return c.id

    async def add_to_path(self, course_id, order):
        from app.models.learning_path import LearningPathCourse

        self.db.add(LearningPathCourse(learning_path_id=self.path_id, course_id=course_id, order=order))
        await self.db.commit()

    async def setup(self):
        from app.models.learning_path import LearningPath, LearningPathKind, LearningPathStatus

        self.teacher, _ = await self.user("INSTRUCTOR")
        self.admin, self.admin_h = await self.user("ADMIN")
        self.uid, self.h = await self.user()
        self.slug = f"p-{uuid.uuid4().hex[:10]}"
        path = LearningPath(title="Test Engineer", slug=self.slug, price=D(300),
                            kind=LearningPathKind.CAREER_TRACK, status=LearningPathStatus.PUBLISHED)
        self.db.add(path)
        await self.db.commit()
        self.path_id = path.id
        self.a, self.b, self.c = [await self.course(p) for p in (100, 150, 250)]
        self.soon = await self.course(0, "COMING_SOON")
        for i, cid in enumerate((self.a, self.b, self.c, self.soon)):
            await self.add_to_path(cid, i)

    async def own(self, course_id, paid=None, source="PAID"):
        """An enrolment; with `paid`, from a PAID order of that amount."""
        from app.models.enrollment import Enrollment, EnrollmentSource
        from app.models.order import Order, OrderStatus, PaymentMethod

        order_id = None
        if paid is not None:
            o = Order(user_id=self.uid, course_id=course_id, amount=D(paid), currency="INR",
                      status=OrderStatus.PAID, payment_method=PaymentMethod.RAZORPAY, paid_at=datetime.now(timezone.utc))
            self.db.add(o)
            await self.db.flush()
            order_id = o.id
        self.db.add(Enrollment(user_id=self.uid, course_id=course_id, source=EnrollmentSource(source), order_id=order_id))
        await self.db.commit()

    async def offer(self, headers=None):
        r = await self.client.get(f"/api/catalog/learning-paths/{self.slug}", headers=self.h if headers is None else headers)
        assert r.status_code == 200, r.text
        return r.json()["offer"]

    async def order(self, expected):
        return await self.client.post(f"/api/learning-paths/{self.path_id}/order",
                                      json={"expected_amount": str(expected)}, headers=self.h)

    async def verify(self, body):
        return await self.client.post(f"/api/orders/{body['order_id']}/verify", headers=self.h, json={
            "razorpay_order_id": body["razorpay_order_id"], "razorpay_payment_id": "pay_1", "razorpay_signature": "s"})

    async def buy(self, expected):
        r = await self.order(expected)
        assert r.status_code == 201, r.text
        assert D(r.json()["amount"]) == D(expected)
        v = await self.verify(r.json())
        assert v.status_code == 200 and v.json()["status"] == "paid", v.text
        return uuid.UUID(r.json()["order_id"])

    async def enrolled(self):
        """{course id: source} of the learner's active enrolments."""
        from sqlalchemy import select

        from app.models.enrollment import Enrollment, EnrollmentStatus

        self.db.expire_all()
        return {cid: s.value for cid, s in (await self.db.execute(
            select(Enrollment.course_id, Enrollment.source)
            .where(Enrollment.user_id == self.uid, Enrollment.status == EnrollmentStatus.ACTIVE))).all()}

    async def lines(self, order_id):
        from sqlalchemy import select

        from app.models.order import OrderCourse

        return dict((await self.db.execute(
            select(OrderCourse.course_id, OrderCourse.amount).where(OrderCourse.order_id == order_id))).all())


@pytest.fixture
def scenario(monkeypatch):
    from app.api.routes import learning_paths, payments
    from app.config import get_settings
    from app.services import enrollment

    settings = get_settings()
    for k, v in (("razorpay_key_id", "rzp_test_key"), ("razorpay_key_secret", "x"), ("razorpay_webhook_secret", WEBHOOK_SECRET)):
        monkeypatch.setattr(settings, k, v)
    mails: list = []
    monkeypatch.setattr(enrollment, "trigger_email", lambda key, to, ctx: mails.append((key, ctx)))
    monkeypatch.setattr(payments, "verify_payment_signature", lambda *a: True)

    async def fake_razorpay(amount, currency, receipt):
        return {"id": f"order_{uuid.uuid4().hex[:14]}", "amount": amount}

    monkeypatch.setattr(learning_paths, "create_razorpay_order", fake_razorpay)

    @asynccontextmanager
    async def world():
        import httpx

        from app.database import AsyncSessionLocal
        from app.main import app

        async with AsyncSessionLocal() as db, httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            w = World(db, client, mails)
            await w.setup()
            yield w

    def run(test):
        async def main():
            from app.database import engine

            try:
                async with world() as w:
                    await test(w)
            finally:
                await engine.dispose()

        asyncio.run(main())

    return run


@needs_db
def test_buy_gives_every_course(scenario):
    async def t(w):
        from app.models.track_enrollment import TrackEnrollment
        from sqlalchemy import select

        visitor = await w.offer({})
        assert (visitor["state"], D(visitor["payable"]), D(visitor["courses_total"])) == ("buy", 300, 500)
        assert (visitor["open_count"], visitor["coming_soon_count"]) == (3, 1)

        oid = await w.buy(300)
        assert await w.enrolled() == {w.a: "PAID", w.b: "PAID", w.c: "PAID", w.soon: "PAID"}
        assert await w.lines(oid) == {w.a: D(60), w.b: D(90), w.c: D(150), w.soon: D(0)}
        assert await w.db.scalar(select(TrackEnrollment.id).where(TrackEnrollment.user_id == w.uid)) is not None
        assert [(k, c["item_title"]) for k, c in w.mails] == [("purchase_confirmation", "Test Engineer career path")]
        assert (await w.offer())["state"] == "owned"
        assert (await w.order(0)).status_code == 409

        rows = (await w.client.get("/api/student/enrollment-summaries", headers=w.h)).json()
        assert rows[0]["course_id"] == str(w.a)  # course 1 comes first
        assert {r["course_id"] for r in rows if r["coming_soon"]} == {str(w.soon)}

    scenario(t)


@needs_db
def test_credit_counts_only_money_paid_for_courses_still_owned(scenario):
    async def t(w):
        from app.models.enrollment import Enrollment, EnrollmentStatus
        from sqlalchemy import update

        other = await w.course(400)
        await w.own(other, paid=400)  # not on the path
        await w.own(w.a, paid=100)
        await w.own(w.b, source="MANUAL")  # granted
        await w.own(w.c, source="PREMIUM")
        o = await w.offer()
        assert (D(o["credit"]), D(o["payable"]), o["owned_count"]) == (100, 200, 2)
        assert D(o["remaining_total"]) == 250

        oid = await w.buy(200)
        assert await w.lines(oid) == {w.a: D(0), w.b: D(0), w.c: D(200), w.soon: D(0)}
        assert (await w.enrolled())[w.c] == "PAID"  # Premium course is now theirs

        # Access taken back (refund of a single course): its payment stops counting.
        await w.db.execute(update(Enrollment).where(Enrollment.user_id == w.uid, Enrollment.course_id == w.a)
                           .values(status=EnrollmentStatus.REVOKED))
        await w.db.commit()
        o = await w.offer()
        assert (o["state"], D(o["credit"]), D(o["payable"])) == ("buy", 200, 100)

    scenario(t)


@needs_db
def test_credit_at_or_over_the_price_claims_the_rest_once(scenario):
    async def t(w):
        from sqlalchemy import func, select

        from app.models.order import Order

        await w.own(w.b, paid=150)
        await w.own(w.c, paid=250)
        o = await w.offer()
        assert (o["state"], D(o["credit"]), D(o["payable"])) == ("claim", 300, 0)
        results = await asyncio.gather(w.order(0), w.order(0))
        assert sorted(r.status_code for r in results) == [201, 409]
        assert set(await w.enrolled()) == {w.a, w.b, w.c, w.soon}
        assert await w.db.scalar(select(func.count(Order.id)).where(Order.learning_path_id == w.path_id)) == 1

    scenario(t)


@needs_db
def test_path_changes_after_the_purchase(scenario):
    async def t(w):
        from sqlalchemy import delete

        from app.models.learning_path import LearningPathCourse

        await w.buy(300)
        await w.db.execute(delete(LearningPathCourse).where(
            LearningPathCourse.learning_path_id == w.path_id, LearningPathCourse.course_id == w.c))
        await w.db.commit()
        assert w.c in await w.enrolled()  # removed from the path, still theirs
        new = await w.course(120)
        await w.add_to_path(new, 9)
        o = await w.offer()
        assert (o["state"], D(o["payable"])) == ("claim", 0)  # added later: no extra cost
        assert (await w.order(0)).json()["status"] == "free"
        assert new in await w.enrolled()

    scenario(t)


@needs_db
def test_only_coming_soon_left_is_not_sold(scenario):
    async def t(w):
        for c in (w.a, w.b, w.c):
            await w.own(c, source="FREE")
        assert (await w.offer())["state"] == "owned"
        assert (await w.order(300)).status_code == 409

    scenario(t)


@needs_db
def test_price_changed_and_open_checkout_reused(scenario):
    async def t(w):
        assert (await w.order(299)).json()["detail"] == "Price changed"
        first, second = (await w.order(300)).json(), (await w.order("300.00")).json()
        assert first["razorpay_order_id"] == second["razorpay_order_id"]
        await w.add_to_path(await w.course(50), 9)  # the path changed: a new order lists it
        third = (await w.order(300)).json()
        assert third["order_id"] != first["order_id"]

    scenario(t)


@needs_db
def test_webhook_grants_what_was_bought_at_checkout(scenario):
    async def t(w):
        body = (await w.order(300)).json()
        late = await w.course(50)
        await w.add_to_path(late, 9)
        raw = json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": {
            "id": "pay_w", "order_id": body["razorpay_order_id"]}}}}).encode()
        sig = hmac.new(WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()
        for _ in range(2):
            r = await w.client.post("/api/payments/webhook", content=raw, headers={"X-Razorpay-Signature": sig})
            assert r.status_code == 200
        assert (await w.verify(body)).json()["status"] == "paid"
        assert set(await w.enrolled()) == {w.a, w.b, w.c, w.soon}
        assert len(w.mails) == 1

    scenario(t)


@needs_db
def test_failed_grant_gives_nothing_and_stays_unpaid(scenario, monkeypatch):
    async def t(w):
        from app.models.order import Order, OrderStatus
        from app.services import enrollment

        body = (await w.order(300)).json()
        real, calls = enrollment.grant_enrollment, []

        async def breaks_on_third(*a, **k):
            calls.append(1)
            if len(calls) == 3:
                raise RuntimeError("boom")
            return await real(*a, **k)

        monkeypatch.setattr(enrollment, "grant_enrollment", breaks_on_third)
        with pytest.raises(RuntimeError):
            await w.verify(body)
        assert await w.enrolled() == {}
        order = await w.db.get(Order, uuid.UUID(body["order_id"]), populate_existing=True)
        assert order.status == OrderStatus.CREATED
        assert (await w.verify(body)).json()["status"] == "paid"  # a retry completes it
        assert len(await w.enrolled()) == 4

    scenario(t)


@needs_db
def test_cancel_after_refund(scenario):
    async def t(w):
        await w.own(w.a, paid=100)
        oid = await w.buy(200)
        url = f"/api/admin/orders/{oid}/cancel-path"
        assert (await w.client.post(url, headers=w.h)).status_code == 403
        r = await w.client.post(url, headers=w.admin_h)
        assert r.json() == {"removed": 3, "kept": 0}
        assert set(await w.enrolled()) == {w.a}  # bought before, on its own
        assert (await w.client.post(url, headers=w.admin_h)).status_code == 409
        o = await w.offer()
        assert (o["state"], D(o["credit"])) == ("buy", 100)
        await w.buy(200)  # can be bought again
        assert len(await w.enrolled()) == 4

    scenario(t)


@needs_db
def test_cancel_keeps_a_course_another_order_covers(scenario):
    async def t(w):
        from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus

        first = await w.buy(300)
        d = await w.course(500)
        p2 = LearningPath(title="Second", slug=f"p-{uuid.uuid4().hex[:10]}", price=D(400),
                          kind=LearningPathKind.CAREER_TRACK, status=LearningPathStatus.PUBLISHED)
        w.db.add(p2)
        await w.db.flush()
        for i, cid in enumerate((w.a, d)):
            w.db.add(LearningPathCourse(learning_path_id=p2.id, course_id=cid, order=i))
        await w.db.commit()
        p1, w.path_id, w.slug = w.path_id, p2.id, p2.slug
        o = await w.offer()
        assert D(o["credit"]) == 60  # course a's share of the first path
        await w.buy(340)
        r = await w.client.post(f"/api/admin/orders/{first}/cancel-path", headers=w.admin_h)
        assert r.json() == {"removed": 3, "kept": 1}
        assert set(await w.enrolled()) == {w.a, d}
        assert p1 != w.path_id

    scenario(t)


@needs_db
def test_not_sold_without_price_as_technology_or_when_free(scenario):
    async def t(w):
        from sqlalchemy import update

        from app.models.site_features import SiteFeatures

        url = f"/api/admin/learning-paths/{w.path_id}"
        assert (await w.client.patch(url, json={"kind": "TECHNOLOGY"}, headers=w.admin_h)).status_code == 422
        assert (await w.client.patch(url, json={"price": 0}, headers=w.admin_h)).status_code == 422
        r = await w.client.patch(url, json={"price": None}, headers=w.admin_h)
        assert r.status_code == 200 and r.json()["price"] is None
        assert await w.offer() is None
        assert (await w.order(300)).status_code == 409
        await w.client.patch(url, json={"price": "350"}, headers=w.admin_h)
        assert D((await w.offer())["payable"]) == 350
        try:
            await w.db.execute(update(SiteFeatures).values(all_courses_free=True))
            await w.db.commit()
            assert await w.offer() is None
        finally:
            await w.db.execute(update(SiteFeatures).values(all_courses_free=False))
            await w.db.commit()

    scenario(t)


@needs_db
def test_admin_reports(scenario):
    async def t(w):
        oid = await w.buy(300)
        row = (await w.client.get(f"/api/admin/orders?q={oid}", headers=w.admin_h)).json()["items"][0]
        assert row["item_title"] == "Test Engineer career path" and row["learning_path_id"] == str(w.path_id)
        s = (await w.client.get("/api/admin/orders/summary", headers=w.admin_h)).json()
        assert [D(p["total_revenue"]) for p in s["by_learning_path"] if p["learning_path_id"] == str(w.path_id)] == [300]
        assert str(w.a) not in {c["course_id"] for c in s["by_course"]}  # counted once
        u = (await w.client.get(f"/api/admin/users/{w.uid}", headers=w.admin_h)).json()
        assert u["orders"][0]["learning_path_title"] == "Test Engineer"
        assert (await w.client.get("/api/admin/orders/export.csv", headers=w.admin_h)).status_code == 200
        assert (await w.client.delete(f"/api/admin/learning-paths/{w.path_id}", headers=w.admin_h)).status_code == 409
        # Deleting the order keeps the courses, as for any other order.
        assert (await w.client.delete(f"/api/admin/orders/{oid}", headers=w.admin_h)).status_code == 204
        assert len(await w.enrolled()) == 4

    scenario(t)


@needs_db
def test_reconcile_loop_settles_a_path_order(scenario, monkeypatch):
    async def t(w):
        from sqlalchemy import update

        from app.models.order import Order
        from app.services import payment_settlement

        body = (await w.order(300)).json()
        await w.db.execute(update(Order).where(Order.id == uuid.UUID(body["order_id"]))
                           .values(created_at=datetime.now(timezone.utc) - timedelta(minutes=10)))
        await w.db.commit()
        monkeypatch.setattr(payment_settlement, "_captured_payment",
                            lambda rz, amount: {"id": "pay_r"} if (rz, amount) == (body["razorpay_order_id"], 30000) else None)
        await payment_settlement.reconcile_recent_orders(w.db)
        assert len(await w.enrolled()) == 4

    scenario(t)
