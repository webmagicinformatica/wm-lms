"""Unit tests for Premium monthly auto-pay (P7): period math, webhook
signatures and event parsing. No database or Razorpay account needed.

Run from backend/:  .venv/bin/python -m pytest tests/test_premium_autopay.py
The end-to-end tests against Postgres are in test_premium_autopay_db.py.
"""

import hashlib
import hmac
import json
from datetime import datetime, timedelta, timezone

from app.config import get_settings
from app.services import razorpay_client
from app.services.premium_autopay import (
    FIRST_PERIOD_GRACE,
    add_months,
    first_period_end,
    from_unix,
    renewal_period_end,
)

UTC = timezone.utc


def test_add_months_keeps_the_day_and_clamps_month_ends():
    assert add_months(datetime(2026, 11, 30, 10, 0, tzinfo=UTC)) == datetime(2026, 12, 30, 10, 0, tzinfo=UTC)
    assert add_months(datetime(2026, 12, 15, tzinfo=UTC)) == datetime(2027, 1, 15, tzinfo=UTC)
    assert add_months(datetime(2027, 1, 31, tzinfo=UTC)) == datetime(2027, 2, 28, tzinfo=UTC)
    assert add_months(datetime(2028, 1, 31, tzinfo=UTC)) == datetime(2028, 2, 29, tzinfo=UTC)  # leap year
    assert add_months(datetime(2026, 1, 31, tzinfo=UTC), 3) == datetime(2026, 4, 30, tzinfo=UTC)
    assert add_months(datetime(2026, 11, 5, tzinfo=UTC), 14) == datetime(2028, 1, 5, tzinfo=UTC)


def test_first_period_is_a_month_plus_grace_from_now():
    now = datetime(2026, 11, 30, 9, 0, tzinfo=UTC)
    assert first_period_end(now) == datetime(2026, 12, 31, 9, 0, tzinfo=UTC)  # 30 Dec + 1 day
    assert FIRST_PERIOD_GRACE == timedelta(days=1)


def test_first_period_starts_after_a_pass_the_member_already_has():
    now = datetime(2026, 11, 30, 9, 0, tzinfo=UTC)
    pass_end = datetime(2026, 12, 20, 12, 0, tzinfo=UTC)
    assert first_period_end(now, pass_end) == datetime(2027, 1, 21, 12, 0, tzinfo=UTC)
    # A pass that already ended (or ends earlier than now) doesn't move the start.
    assert first_period_end(now, now - timedelta(days=3)) == first_period_end(now)


def test_renewal_on_time_extends_from_the_paid_until_date_without_drift():
    signup = datetime(2026, 11, 30, 9, 0, tzinfo=UTC)
    # Razorpay debits on the sign-up day each month (clamped: 28 Feb, then
    # 30 Mar again) and each charged webhook carries the next debit (charge_at).
    end = first_period_end(signup, None, add_months(signup, 1))
    for month in range(1, 25):
        charge_time = add_months(signup, month)
        next_charge = add_months(signup, month + 1)
        assert charge_time < end, (month, charge_time, end)
        end = renewal_period_end(charge_time, end, next_charge)
        # Access always outlasts the next debit, by at most a few days.
        assert next_charge < end <= next_charge + timedelta(days=4), (month, next_charge, end)


def test_month_end_without_razorpay_dates_still_adds_a_month():
    end = datetime(2027, 1, 31, 9, 0, tzinfo=UTC)
    assert renewal_period_end(end - timedelta(days=1), end) == datetime(2027, 2, 28, 9, 0, tzinfo=UTC)


def test_late_renewal_extends_from_now():
    end = datetime(2026, 12, 31, 9, 0, tzinfo=UTC)
    late = end + timedelta(days=4)  # retried payment went through after access lapsed
    assert renewal_period_end(late, end) == add_months(late)
    assert renewal_period_end(late, None) == add_months(late)


def test_from_unix():
    assert from_unix(1767225600) == datetime(2026, 1, 1, tzinfo=UTC)
    assert from_unix(None) is None
    assert from_unix("bad") is None


def _sign(body: str, secret: str) -> str:
    return hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()


def test_webhook_signature_is_checked_with_the_webhook_secret(monkeypatch):
    monkeypatch.setattr(get_settings(), "razorpay_webhook_secret", "test-webhook-secret")
    body = json.dumps({"event": "subscription.charged", "payload": {"subscription": {"entity": {"id": "sub_X"}}}})
    assert razorpay_client.verify_webhook_signature(body, _sign(body, "test-webhook-secret"))
    assert not razorpay_client.verify_webhook_signature(body, _sign(body, "another-secret"))
    assert not razorpay_client.verify_webhook_signature(body + " ", _sign(body, "test-webhook-secret"))
    assert not razorpay_client.verify_webhook_signature(body, "")


def test_checkout_signature_uses_payment_and_subscription_ids(monkeypatch):
    # Razorpay signs "<payment_id>|<subscription_id>" with the key secret.
    monkeypatch.setattr(get_settings(), "razorpay_key_secret", "test-key-secret")
    monkeypatch.setattr(razorpay_client, "_client", None)
    good = hmac.new(b"test-key-secret", b"pay_1|sub_1", hashlib.sha256).hexdigest()
    try:
        assert razorpay_client.verify_subscription_signature("sub_1", "pay_1", good)
        assert not razorpay_client.verify_subscription_signature("sub_2", "pay_1", good)
    finally:
        razorpay_client._client = None


def test_late_failure_events_for_a_paid_month_are_stale():
    from app.services.premium_autopay import is_stale_failure

    t = datetime(2026, 12, 30, 9, 0, tzinfo=UTC)
    # Razorpay's paid_count says how many charges had succeeded when the event was raised.
    assert is_stale_failure(1, 2, None, None)  # about month 2, which has since been paid
    assert not is_stale_failure(2, 2, None, None)  # a real failure of month 3
    assert not is_stale_failure(0, 0, None, None)
    # Without paid_count: an event older than the last charge applied is stale.
    assert is_stale_failure(None, 2, t - timedelta(hours=1), t)
    assert not is_stale_failure(None, 2, t + timedelta(hours=1), t)
    assert not is_stale_failure(None, 0, t, None)


def test_razorpay_calls_have_a_timeout(monkeypatch):
    import requests

    seen = {}

    def fake_request(self, method, url, **kwargs):
        seen.update(kwargs)
        raise requests.exceptions.ConnectTimeout("slow")

    monkeypatch.setattr(requests.Session, "request", fake_request)
    monkeypatch.setattr(razorpay_client, "_client", None)
    try:
        try:
            razorpay_client.get_client().subscription.fetch("sub_x")
        except requests.exceptions.Timeout:
            pass
        assert seen["timeout"] == razorpay_client.RAZORPAY_TIMEOUT == (5, 20)
    finally:
        razorpay_client._client = None


def test_razorpay_timeout_becomes_a_clean_502(monkeypatch):
    import asyncio

    import requests

    from app.services.premium_autopay import AutopayError, _razorpay

    def slow():
        raise requests.exceptions.ReadTimeout("slow")

    try:
        asyncio.run(_razorpay(slow))
        raise AssertionError("expected AutopayError")
    except AutopayError as exc:
        assert exc.status_code == 502 and "Razorpay" in exc.detail
