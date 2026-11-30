import razorpay
import requests
from razorpay.errors import SignatureVerificationError

from app.config import get_settings

_client: razorpay.Client | None = None

# (connect, read) seconds for every Razorpay API call. The SDK sets no
# timeout of its own, and some callers hold database locks while they wait
# (Premium auto-pay); a timeout raises a requests exception, which callers
# turn into a clean "try again" error (premium_autopay._razorpay -> 502).
RAZORPAY_TIMEOUT = (5, 20)


class _TimeoutSession(requests.Session):
    def request(self, *args, **kwargs):
        kwargs.setdefault("timeout", RAZORPAY_TIMEOUT)
        return super().request(*args, **kwargs)


def get_client() -> razorpay.Client:
    global _client
    if _client is None:
        settings = get_settings()
        _client = razorpay.Client(session=_TimeoutSession(), auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
    return _client


def create_order(amount_paise: int, currency: str, receipt: str) -> dict:
    return get_client().order.create(
        data={
            "amount": amount_paise,
            "currency": currency,
            "receipt": receipt,
            "payment_capture": 1,
        }
    )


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
