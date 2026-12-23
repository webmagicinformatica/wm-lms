import asyncio
import logging
import threading
import time

import razorpay
import requests
from razorpay.errors import SignatureVerificationError

from app.config import get_settings

logger = logging.getLogger(__name__)

_client: razorpay.Client | None = None

# (connect, read) seconds for every Razorpay API call. The SDK sets no
# timeout of its own, and some callers hold database locks while they wait
# (Premium auto-pay); a timeout raises a requests exception, which callers
# turn into a clean "try again" error (premium_autopay._razorpay -> 502).
# Razorpay answers an order create in well under a second; 6 s read leaves
# room for a slow moment and still lets create_order retry within the
# checkout button's 30 s limit (frontend SLOW_MS).
RAZORPAY_TIMEOUT = (4, 6)

# A pooled keep-alive connection that sat idle this long is dropped before
# the next call instead of being reused. Cloud NAT / load balancers silently
# forget idle TCP flows (Azure: about 4 minutes), and a request written to
# such a socket gets no answer at all: it hangs until the read timeout
# (the ReadTimeout on POST /api/orders, 14-23 Dec 2026). A fresh connection
# costs one TLS handshake.
IDLE_RESET_SECONDS = 60

# create_order: at most this many attempts, only after a timeout or a
# connection error, and never past RETRY_BUDGET_SECONDS in total.
CREATE_ORDER_ATTEMPTS = 3
RETRY_BACKOFF_SECONDS = (0.5, 1.5)
RETRY_BUDGET_SECONDS = 24
# The receipt lookup before a retry is a quick read; it gets less time.
LOOKUP_TIMEOUT = (3, 3)

# What a buyer sees when Razorpay can't be reached (API returns 503 with this
# detail and code; the checkout buttons show it as is).
PAYMENT_SLOW_MESSAGE = "Payment service is slow, please try again."
PAYMENT_SLOW_CODE = "payment_provider_slow"

# Network failures worth another attempt: the request may not have reached
# Razorpay, or its answer was lost. Everything else (4xx, 5xx, bad data) is not,
# nor are certificate and proxy errors (ConnectionError subclasses that a
# retry can't fix).
RETRYABLE = (requests.exceptions.Timeout, requests.exceptions.ConnectionError)
NOT_RETRYABLE = (requests.exceptions.SSLError, requests.exceptions.ProxyError)


class RazorpayUnavailable(Exception):
    """Razorpay didn't answer in time after every allowed attempt. The API
    turns it into a 503 with PAYMENT_SLOW_MESSAGE (app.main)."""


class _TimeoutSession(requests.Session):
    def __init__(self) -> None:
        super().__init__()
        self._last_used = time.monotonic()
        self._lock = threading.Lock()

    def request(self, *args, **kwargs):
        kwargs.setdefault("timeout", RAZORPAY_TIMEOUT)
        with self._lock:
            now = time.monotonic()
            if now - self._last_used > IDLE_RESET_SECONDS:
                # Closes only idle pooled connections; the session stays usable.
                for adapter in self.adapters.values():
                    adapter.close()
            self._last_used = now
        return super().request(*args, **kwargs)


def get_client() -> razorpay.Client:
    global _client
    if _client is None:
        settings = get_settings()
        _client = razorpay.Client(session=_TimeoutSession(), auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
    return _client


def _find_order_by_receipt(amount_paise: int, currency: str, receipt: str) -> dict | None:
    """The Razorpay order an earlier attempt may have created before its
    answer was lost (a read timeout after the request was sent). Razorpay
    doesn't refuse a second order with the same receipt, so a retry looks
    first. A failed lookup returns None: the retry then creates a new order,
    and an unpaid duplicate is harmless (nobody is ever sent to pay it, and
    Razorpay leaves unpaid orders alone)."""
    try:
        found = get_client().order.all({"receipt": receipt, "count": 5}, timeout=LOOKUP_TIMEOUT)
    except Exception:
        logger.warning("razorpay order lookup by receipt failed", exc_info=True)
        return None
    for item in (found or {}).get("items") or []:
        if (
            item.get("receipt") == receipt
            and int(item.get("amount") or 0) == amount_paise
            and str(item.get("currency") or "").upper() == currency.upper()
            and item.get("status") == "created"
        ):
            return item
    return None


def create_order(amount_paise: int, currency: str, receipt: str) -> dict:
    """Creates a Razorpay order, retrying after a timeout or connection error.

    Safe to retry because each order carries our own id as its `receipt`:
    before another attempt we fetch the order by receipt and reuse it if the
    earlier attempt did reach Razorpay, so one checkout never gets two orders.
    Raises RazorpayUnavailable when every attempt failed that way.
    Blocking (the SDK uses requests): async routes call create_order_async."""
    data = {"amount": amount_paise, "currency": currency, "receipt": receipt, "payment_capture": 1}
    started = time.monotonic()
    last_exc: Exception | None = None
    for attempt in range(1, CREATE_ORDER_ATTEMPTS + 1):
        if attempt > 1:
            existing = _find_order_by_receipt(amount_paise, currency, receipt)
            if existing is not None:
                logger.info("razorpay order for receipt %s found on retry %d", receipt, attempt)
                return existing
        try:
            return get_client().order.create(data=data)
        except NOT_RETRYABLE:
            raise
        except RETRYABLE as exc:
            last_exc = exc
            logger.warning("razorpay order create attempt %d/%d failed: %s", attempt, CREATE_ORDER_ATTEMPTS, type(exc).__name__)
            if attempt == CREATE_ORDER_ATTEMPTS:
                break
            pause = RETRY_BACKOFF_SECONDS[min(attempt - 1, len(RETRY_BACKOFF_SECONDS) - 1)]
            # Room for the pause, a receipt lookup and one more attempt, each at
            # its worst (connect + read), so the buyer hears back inside 30 s.
            if time.monotonic() - started + pause + sum(LOOKUP_TIMEOUT) + sum(RAZORPAY_TIMEOUT) > RETRY_BUDGET_SECONDS:
                break
            time.sleep(pause)
    raise RazorpayUnavailable(f"Razorpay order create failed after retries: {type(last_exc).__name__}") from last_exc


async def create_order_async(amount_paise: int, currency: str, receipt: str) -> dict:
    """create_order off the event loop. The SDK blocks; called inline in an
    async route it froze every other request on the worker while it waited."""
    return await asyncio.to_thread(create_order, amount_paise, currency, receipt)


def verify_payment_signature(
    razorpay_order_id: str, razorpay_payment_id: str, razorpay_signature: str
) -> bool:
    try:
        return get_client().utility.verify_payment_signature(
            {
                "razorpay_order_id": razorpay_order_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature,
            }
        )
    except SignatureVerificationError:
        return False


def verify_webhook_signature(body: str, signature: str) -> bool:
    settings = get_settings()
    try:
        return get_client().utility.verify_webhook_signature(
            body, signature, settings.razorpay_webhook_secret
        )
    except SignatureVerificationError:
        return False


def create_plan(amount_paise: int, currency: str, name: str) -> dict:
    return get_client().plan.create(
        data={
            "period": "monthly",
            "interval": 1,
            "item": {"name": name, "amount": amount_paise, "currency": currency},
        }
    )


def create_subscription(plan_id: str, notes: dict | None = None, expire_by: int | None = None) -> dict:
    # total_count is required by Razorpay even for an open-ended subscription --
    # 120 monthly cycles (10 years) stands in for "renews until cancelled".
    # expire_by (unix time): the authorisation must happen before then, or
    # Razorpay expires the subscription (Premium auto-pay uses 1 hour).
    data = {
        "plan_id": plan_id,
        "total_count": 120,
        "customer_notify": 1,
        "notes": notes or {},
    }
    if expire_by is not None:
        data["expire_by"] = expire_by
    return get_client().subscription.create(data=data)


def cancel_subscription(razorpay_subscription_id: str, cancel_at_cycle_end: bool = False) -> dict:
    return get_client().subscription.cancel(
        razorpay_subscription_id, {"cancel_at_cycle_end": 1 if cancel_at_cycle_end else 0}
    )


def fetch_subscription(razorpay_subscription_id: str) -> dict:
    return get_client().subscription.fetch(razorpay_subscription_id)


def cancel_subscription_best_effort(razorpay_subscription_id: str) -> None:
    """Like cancel_subscription, but swallows any error Razorpay returns.

    Only use this for a subscription that was never actually authorized
    (still CREATED, no live mandate) -- Razorpay may have no record of it at
    all (e.g. test-mode data cleared, or the create call partially failed),
    in which case there's nothing real to cancel on their end and a raw
    exception here shouldn't block the local cancellation. Never use this
    for a genuinely ACTIVE subscription -- a real recurring mandate failing
    to cancel is a real problem the caller needs to know about, not
    something to silently swallow.
    """
    try:
        cancel_subscription(razorpay_subscription_id)
    except Exception:
        pass


def verify_subscription_signature(
    razorpay_subscription_id: str, razorpay_payment_id: str, razorpay_signature: str
) -> bool:
    try:
        return get_client().utility.verify_subscription_payment_signature(
            {
                "razorpay_subscription_id": razorpay_subscription_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature,
            }
        )
    except SignatureVerificationError:
        return False
