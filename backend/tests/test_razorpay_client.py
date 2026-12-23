"""Unit tests for Razorpay order creation under timeouts (checkout ReadTimeout,
14-23 Dec 2026). The Razorpay SDK and its HTTP session are mocked: no
network, no Razorpay account, no database.

Run from backend/:  python -m pytest tests/test_razorpay_client.py
"""

import asyncio
from unittest.mock import MagicMock

import pytest
import requests
from fastapi import APIRouter
from fastapi.testclient import TestClient

from app.services import razorpay_client as rzp

ORDER = {"id": "order_TEST1", "amount": 14900, "currency": "INR", "receipt": "r-1", "status": "created"}


@pytest.fixture
def client(monkeypatch):
    fake = MagicMock()
    fake.order.all.return_value = {"items": []}
    monkeypatch.setattr(rzp, "get_client", lambda: fake)
    monkeypatch.setattr(rzp.time, "sleep", lambda s: None)
    return fake


def test_success_first_time_needs_no_lookup(client):
    client.order.create.return_value = ORDER
    assert rzp.create_order(14900, "INR", "r-1") == ORDER
    assert client.order.create.call_count == 1
    client.order.all.assert_not_called()
    sent = client.order.create.call_args.kwargs["data"]
    assert sent == {"amount": 14900, "currency": "INR", "receipt": "r-1", "payment_capture": 1}


def test_read_timeout_then_success_retries_once(client):
    client.order.create.side_effect = [requests.exceptions.ReadTimeout("slow"), ORDER]
    assert rzp.create_order(14900, "INR", "r-1") == ORDER
    assert client.order.create.call_count == 2
    # Looked for an order the first attempt may have created, by receipt.
    args, kwargs = client.order.all.call_args
    assert args[0]["receipt"] == "r-1"
    assert kwargs["timeout"] == rzp.LOOKUP_TIMEOUT


def test_retry_reuses_the_order_a_timed_out_attempt_created(client):
    client.order.create.side_effect = requests.exceptions.ReadTimeout("answer lost")
    client.order.all.return_value = {"items": [ORDER]}
    assert rzp.create_order(14900, "INR", "r-1") == ORDER
    assert client.order.create.call_count == 1  # never a second order for one receipt


def test_lookup_ignores_orders_that_dont_match(client):
    other = [
        {**ORDER, "receipt": "r-2"},
        {**ORDER, "amount": 9900},
        {**ORDER, "currency": "USD"},
        {**ORDER, "status": "paid"},
    ]
    client.order.all.return_value = {"items": other}
    client.order.create.side_effect = [requests.exceptions.ReadTimeout("slow"), ORDER]
    assert rzp.create_order(14900, "INR", "r-1") == ORDER
    assert client.order.create.call_count == 2


def test_failed_lookup_still_retries(client):
    client.order.all.side_effect = requests.exceptions.ConnectTimeout("lookup slow")
    client.order.create.side_effect = [requests.exceptions.ConnectionError("reset"), ORDER]
    assert rzp.create_order(14900, "INR", "r-1") == ORDER


def test_connection_errors_get_three_attempts_then_unavailable(client):
    client.order.create.side_effect = requests.exceptions.ConnectionError("down")
    with pytest.raises(rzp.RazorpayUnavailable):
        rzp.create_order(14900, "INR", "r-1")
    assert client.order.create.call_count == rzp.CREATE_ORDER_ATTEMPTS == 3


def test_retries_stop_at_the_time_budget(client, monkeypatch):
    # Each failed attempt "takes" a full read timeout: after the first
    # (6 s) there is room for one more; after the second (12 s) there isn't,
    # so the buyer gets an answer well inside the 30 s checkout limit.
    clock = {"t": 1000.0}
    monkeypatch.setattr(rzp.time, "monotonic", lambda: clock["t"])

    def slow(**kwargs):
        clock["t"] += rzp.RAZORPAY_TIMEOUT[1]
        raise requests.exceptions.ReadTimeout("slow")

    client.order.create.side_effect = slow
    with pytest.raises(rzp.RazorpayUnavailable):
        rzp.create_order(14900, "INR", "r-1")
    assert client.order.create.call_count == 2
    assert clock["t"] - 1000.0 < 30


def test_worst_case_stays_inside_the_checkout_limit():
    # First attempt, pause, lookup and second attempt, each at its worst.
    worst = sum(rzp.RAZORPAY_TIMEOUT) + rzp.RETRY_BACKOFF_SECONDS[0] + sum(rzp.LOOKUP_TIMEOUT) + sum(rzp.RAZORPAY_TIMEOUT)
    assert worst < 30


@pytest.mark.parametrize(
    "exc",
    [
        __import__("razorpay").errors.BadRequestError("bad amount"),
        __import__("razorpay").errors.ServerError("500"),
        requests.exceptions.HTTPError("http"),
        requests.exceptions.SSLError("bad certificate"),
        requests.exceptions.ProxyError("proxy refused"),
        ValueError("bad json"),
    ],
)
def test_other_errors_are_not_retried(client, exc):
    client.order.create.side_effect = exc
    with pytest.raises(type(exc)):
        rzp.create_order(14900, "INR", "r-1")
    assert client.order.create.call_count == 1


def test_create_order_async_runs_off_the_event_loop(client):
    client.order.create.return_value = ORDER
    assert asyncio.run(rzp.create_order_async(14900, "INR", "r-1")) == ORDER


def test_session_sets_timeout_and_drops_idle_connections(monkeypatch):
    seen = {}

    def fake_request(self, *args, **kwargs):
        seen["timeout"] = kwargs.get("timeout")
        return "ok"

    monkeypatch.setattr(requests.Session, "request", fake_request)
    session = rzp._TimeoutSession()
    closed = []
    for adapter in session.adapters.values():
        monkeypatch.setattr(adapter, "close", lambda a=adapter: closed.append(a))

    assert session.request("POST", "https://api.razorpay.com/v1/orders") == "ok"
    assert seen["timeout"] == rzp.RAZORPAY_TIMEOUT
    assert closed == []  # just used: pooled connections kept

    session._last_used -= rzp.IDLE_RESET_SECONDS + 1
    session.request("GET", "https://api.razorpay.com/v1/orders", timeout=(1, 1))
    assert seen["timeout"] == (1, 1)
    assert len(closed) == len(session.adapters)  # idle too long: reconnect


def test_api_answers_503_with_a_clear_message(monkeypatch):
    """A RazorpayUnavailable escaping a route becomes 503 + the buyer message
    (the checkout buttons show it), and is still logged to /admin/errors."""
    import app.main as main

    recorded = []

    async def fake_record(exc, **kwargs):
        recorded.append((type(exc).__name__, kwargs.get("source")))

    monkeypatch.setattr(main, "record_error", fake_record)
    router = APIRouter()

    @router.post("/__test/razorpay-slow")
    async def boom():
        raise rzp.RazorpayUnavailable("timed out")

    main.app.include_router(router)
    try:
        response = TestClient(main.app).post("/__test/razorpay-slow")
    finally:
        main.app.router.routes[:] = [r for r in main.app.router.routes if getattr(r, "path", "") != "/__test/razorpay-slow"]
    assert response.status_code == 503
    assert response.json() == {"detail": rzp.PAYMENT_SLOW_MESSAGE, "code": rzp.PAYMENT_SLOW_CODE}
    assert recorded == [("RazorpayUnavailable", "razorpay")]
