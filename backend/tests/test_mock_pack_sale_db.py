"""Mock-test packs sold on their own alongside Premium (MT-01).

With Premium on, a pack can be bought when it's sold separately at a price above 0; otherwise the order answers
409 as before. With Premium off every pack is on sale (the old flow). The pack read says so (`sales_open`), a
locked full exam's 402 mentions buying, and the admin can switch a pack off.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_mock_pack_sale_db.py
"""

import os
import uuid
from decimal import Decimal
from types import SimpleNamespace

import pytest

from tests.test_course_progress_db import _client, run

needs_db = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def test_pack_on_sale_rule():
    from app.api.routes.mock_tests import pack_on_sale

    pack = lambda sold, price: SimpleNamespace(sold_separately=sold, price=Decimal(price))  # noqa: E731
    assert pack_on_sale(pack(False, "0"), premium_enabled=False)  # Premium off: the old flow
    assert pack_on_sale(pack(True, "199"), premium_enabled=True)
    assert not pack_on_sale(pack(False, "199"), premium_enabled=True)
    assert not pack_on_sale(pack(True, "0"), premium_enabled=True)  # never free next to Premium


@needs_db
def test_single_pack_sale_alongside_premium(monkeypatch):
    import app.api.routes.mock_tests as routes
    import app.api.routes.payments as payments

    async def fake_order(amount, currency, receipt):
        return {"id": f"order_{receipt[:8]}", "amount": amount}

    monkeypatch.setattr(routes, "create_razorpay_order", fake_order)
    # Stands in for Razorpay's check: any signature "valid" passes (the route must still bind it to the order).
    monkeypatch.setattr(payments, "verify_payment_signature", lambda o, p, sig: sig == "valid")

    async def body():
        from sqlalchemy import select

        from app.core.security import create_token
        from app.database import AsyncSessionLocal
        from app.models.certification import Certification, CertificationStatus
        from app.models.mock_test import MockExam, MockQuestion, MockTestPack
        from app.models.order import Order, OrderStatus
        from app.models.user import Role, User
        from app.services.site_features import get_site_features

        tag = uuid.uuid4().hex[:8]
        slug = f"mt-sale-{tag}"
        async with AsyncSessionLocal() as db:
            features = await get_site_features(db)
            saved = (features.premium_enabled, features.courses_visible)
            features.premium_enabled, features.courses_visible = True, True
            learner = User(name="Buyer", email=f"mt-{tag}@example.com", role=Role.STUDENT)
            admin = User(name="Admin", email=f"mt-admin-{tag}@example.com", role=Role.ADMIN)
            cert = Certification(title=f"Sale test {tag}", slug=slug, status=CertificationStatus.PUBLISHED, exam_domains=[])
            db.add_all([learner, admin, cert])
            await db.flush()
            pack = MockTestPack(certification_id=cert.id, exam_code="SALE", duration_minutes=30, is_published=True,
                                domains=[{"name": "D1", "weight": 100}])
            db.add(pack)
            await db.flush()
            exam = MockExam(pack_id=pack.id, title="Practice Exam 1", order=1)
            db.add(exam)
            await db.flush()
            db.add(MockQuestion(exam_id=exam.id, order=1, type="single", choose=1, domain="D1", prompt="Q?",
                                options=["a", "b", "c", "d"], correct=[1], explanation="Because.", references=[]))
            await db.commit()
            ids = SimpleNamespace(pack=pack.id, exam=exam.id, learner=learner.id)
            # New packs default to the owner's price and are sold on their own.
            assert pack.price == Decimal("199") and pack.sold_separately is True
            tok = {"Authorization": f"Bearer {create_token(learner.id, 'STUDENT', 'access', has_phone=True)}"}
            atok = {"Authorization": f"Bearer {create_token(admin.id, 'ADMIN', 'access', has_phone=True)}"}

        try:
            async with _client() as client:
                r = await client.get(f"/api/mock-tests/{slug}", headers=tok)
                assert r.status_code == 200, r.text
                assert r.json()["sales_open"] is True and r.json()["premium_enabled"] is True
                assert Decimal(r.json()["price"]) == Decimal("199")

                r = await client.post(f"/api/mock-exams/{ids.exam}/attempts", headers=tok)
                assert r.status_code == 402 and "buy just this mock test" in r.json()["detail"], r.text

                r = await client.post(f"/api/mock-tests/{ids.pack}/order", headers=tok)
                assert r.status_code == 201, r.text
                assert r.json()["status"] == "pending" and Decimal(r.json()["amount"]) == Decimal("199")
                assert r.json()["razorpay_order_id"].startswith("order_")
                first = r.json()
                # A second tab / retry reuses the open order: no second charge.
                r = await client.post(f"/api/mock-tests/{ids.pack}/order", headers=tok)
                assert r.status_code == 201 and r.json()["order_id"] == first["order_id"], r.text
                assert r.json()["razorpay_order_id"] == first["razorpay_order_id"]

                # Admin switches it off: back to Premium only.
                r = await client.patch(f"/api/admin/mock-tests/{ids.pack}", headers=atok, json={"sold_separately": False})
                assert r.status_code == 200 and r.json()["sold_separately"] is False, r.text
                assert (await client.get(f"/api/mock-tests/{slug}", headers=tok)).json()["sales_open"] is False
                r = await client.post(f"/api/mock-tests/{ids.pack}/order", headers=tok)
                assert r.status_code == 409 and "included in Premium" in r.json()["detail"], r.text
                r = await client.post(f"/api/mock-exams/{ids.exam}/attempts", headers=tok)
                assert r.status_code == 402 and "buy" not in r.json()["detail"], r.text

                # Switched on but priced 0: not sold next to Premium (no free unlock).
                await client.patch(f"/api/admin/mock-tests/{ids.pack}", headers=atok, json={"sold_separately": True, "price": 0})
                assert (await client.post(f"/api/mock-tests/{ids.pack}/order", headers=tok)).status_code == 409

                # Admin detail carries the switch.
                d = (await client.get(f"/api/admin/mock-tests/{ids.pack}", headers=atok)).json()
                assert d["sold_separately"] is True and Decimal(str(d["price"])) == 0

                # Back on sale at ₹199 and paid: a signature for another Razorpay order is refused,
                # the right one unlocks the pack for good while Premium is on.
                await client.patch(f"/api/admin/mock-tests/{ids.pack}", headers=atok, json={"price": 199})
                r = await client.post(f"/api/mock-tests/{ids.pack}/order", headers=tok)
                assert r.status_code == 201 and r.json()["order_id"] == first["order_id"], r.text
                verify = f"/api/orders/{first['order_id']}/verify"
                wrong = {"razorpay_order_id": "order_someone_else", "razorpay_payment_id": "pay_1", "razorpay_signature": "valid"}
                r = await client.post(verify, headers=tok, json=wrong)
                assert r.status_code == 400 and "doesn't match" in r.json()["detail"], r.text
                right = {**wrong, "razorpay_order_id": first["razorpay_order_id"]}
                r = await client.post(verify, headers=tok, json=right)
                assert r.status_code == 200 and r.json()["status"] == "paid", r.text
                assert (await client.post(verify, headers=tok, json=right)).status_code == 200  # retry: no re-fulfil
                pr = (await client.get(f"/api/mock-tests/{slug}", headers=tok)).json()
                assert pr["access"] == "purchased", pr
                r = await client.post(f"/api/mock-exams/{ids.exam}/attempts", headers=tok)
                assert r.status_code in (200, 201), r.text
                r = await client.post(f"/api/mock-tests/{ids.pack}/order", headers=tok)
                assert r.status_code == 409 and "already have" in r.json()["detail"], r.text

            async with AsyncSessionLocal() as db:
                orders = list(await db.scalars(select(Order).where(Order.user_id == ids.learner)))
                assert len(orders) == 1 and orders[0].amount == Decimal("199")
                assert orders[0].status == OrderStatus.PAID
        finally:
            async with AsyncSessionLocal() as db:
                features = await get_site_features(db)
                features.premium_enabled, features.courses_visible = saved
                await db.commit()

    run(body)
