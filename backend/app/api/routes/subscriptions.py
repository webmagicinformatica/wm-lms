from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import get_live_subscription
from app.core.deps import require_role
from app.database import get_db
from app.models.cart_item import CartItem
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.models.user import Role, User
from app.schemas.subscription import SubscriptionRead
from app.services.mailer import trigger_email
from app.services.premium_autopay import AutopayError, cancel_autopay, handle_webhook as handle_autopay_webhook
from app.services.razorpay_client import (
    cancel_subscription as cancel_razorpay_subscription,
    cancel_subscription_best_effort,
    verify_webhook_signature,
)
from app.services.site_features import require_feature

router = APIRouter(prefix="/api/subscriptions", tags=["subscriptions"])


async def get_plan_definition(
    db: AsyncSession, plan: SubscriptionPlan
) -> SubscriptionPlanDefinition | None:
    return await db.scalar(
        select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == plan)
    )


LIVE_STATUSES = (SubscriptionStatus.CREATED, SubscriptionStatus.ACTIVE)


@router.get("/me", response_model=SubscriptionRead | None)
async def get_my_subscription(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> Subscription | None:
    return await db.scalar(
        select(Subscription)
        .where(Subscription.user_id == user.id)
        .order_by(Subscription.created_at.desc())
    )


TRIAL_DURATION = timedelta(days=7)


@router.post(
    "/trial", response_model=SubscriptionRead, status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_feature("subscriptions"))],
)
async def start_trial(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> Subscription:
    """Free, no payment method required -- self-serve, one per user ever
    (checked below), auto-expires after 7 days via current_period_end (see
    app.core.access.not_expired_clause), no cron job needed."""
    existing_live = await get_live_subscription(db, user.id)
    if existing_live is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already subscribed")

    ever_trialed = await db.scalar(
        select(Subscription).where(
            Subscription.user_id == user.id, Subscription.plan == SubscriptionPlan.TRIAL
        )
    )
    if ever_trialed is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Free trial already used")

    plan_def = await get_plan_definition(db, SubscriptionPlan.TRIAL)
    if plan_def is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Trial is not configured yet"
        )

    now = datetime.now(timezone.utc)
    subscription = Subscription(
        user_id=user.id,
        plan=SubscriptionPlan.TRIAL,
        status=SubscriptionStatus.ACTIVE,
        source=SubscriptionSource.TRIAL,
        razorpay_subscription_id=None,
        amount=Decimal("0"),
        currency=plan_def.currency,
        current_period_end=now + TRIAL_DURATION,
    )
    db.add(subscription)
    await db.commit()
    await db.refresh(subscription)
    trigger_email(
        "subscription_started",
        user.email,
        {"user_name": user.name, "plan_name": "Free Trial", "amount": "0", "currency": subscription.currency},
    )
    return subscription


@router.post("/{subscription_id}/cancel", response_model=SubscriptionRead)
async def cancel(
    subscription_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> Subscription:
    subscription = await db.get(Subscription, subscription_id)
    if subscription is None or subscription.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found")
    if subscription.autopay_state is not None:
        # Premium auto-pay: stop future payments, keep the paid time
        # (POST /api/premium/autopay/cancel is the usual way in).
        try:
            return await cancel_autopay(db, subscription.user_id)
        except AutopayError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    if subscription.status not in LIVE_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Subscription is not active")

    # A CREATED, still-Razorpay-sourced subscription was never actually
    # authorized (checkout was started, then abandoned) -- Razorpay may not
    # even recognize the id anymore (e.g. stale/cleared data), so a raw
    # cancel-API failure here shouldn't block the user from clearing it out.
    # A genuinely ACTIVE subscription has a real live mandate, so a failed
    # cancel there is a real problem the caller needs to see.
    was_never_paid = (
        subscription.status == SubscriptionStatus.CREATED
        and subscription.source == SubscriptionSource.RAZORPAY
    )

    if subscription.source == SubscriptionSource.RAZORPAY:
        if was_never_paid:
            cancel_subscription_best_effort(subscription.razorpay_subscription_id)
        else:
            cancel_razorpay_subscription(subscription.razorpay_subscription_id)
    subscription.status = SubscriptionStatus.CANCELLED
    subscription.cancelled_at = datetime.now(timezone.utc)

    # The cart item for a pending plan stays in the cart through the whole
    # CREATED phase (see cart.py's _checkout_plan_item) -- it and this
    # subscription are two views of the same pending purchase, so
    # cancelling here must also clear it from the cart, mirroring what
    # removing it from the cart does to this subscription.
    cart_item = await db.scalar(
        select(CartItem).where(CartItem.user_id == user.id, CartItem.plan == subscription.plan)
    )
    if cart_item is not None:
        await db.delete(cart_item)

    await db.commit()
    await db.refresh(subscription)
    trigger_email(
        "subscription_cancelled",
        user.email,
        {"user_name": user.name, "plan_name": subscription.plan.value.title()},
    )
    return subscription


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def subscription_webhook(request: Request, db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")

    if not verify_webhook_signature(body.decode("utf-8"), signature):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid signature")

    payload = await request.json()
    event = payload.get("event", "")
    entity = payload.get("payload", {}).get("subscription", {}).get("entity", {})
    razorpay_subscription_id = entity.get("id")
    if not razorpay_subscription_id:
        return {"status": "ignored"}

    subscription = await db.scalar(
        select(Subscription).where(Subscription.razorpay_subscription_id == razorpay_subscription_id)
    )
    if subscription is None:
        return {"status": "ignored"}

    # Premium monthly auto-pay (P7): its own rules (each payment extends
    # Premium once; failures and cancellations keep the paid time).
    if subscription.autopay_state is not None:
        return {"status": await handle_autopay_webhook(db, subscription, event, payload)}

    current_end = entity.get("current_end")
    if current_end:
        subscription.current_period_end = datetime.fromtimestamp(current_end, tz=timezone.utc)

    was_already_cancelled = subscription.status == SubscriptionStatus.CANCELLED

    if event in ("subscription.activated", "subscription.charged"):
        subscription.status = SubscriptionStatus.ACTIVE
    elif event == "subscription.halted":
        subscription.status = SubscriptionStatus.HALTED
    elif event == "subscription.cancelled":
        subscription.status = SubscriptionStatus.CANCELLED
        subscription.cancelled_at = datetime.now(timezone.utc)
    elif event == "subscription.completed":
        subscription.status = SubscriptionStatus.COMPLETED

    await db.commit()

    if event == "subscription.cancelled" and not was_already_cancelled:
        # Covers a Razorpay-side cancellation (e.g. failed retries) that
        # didn't go through the user-initiated cancel() endpoint above --
        # that endpoint already sends its own email and sets CANCELLED
        # before calling Razorpay, so this won't double-send for it.
        user = await db.get(User, subscription.user_id)
        if user is not None:
            trigger_email(
                "subscription_cancelled",
                user.email,
                {"user_name": user.name, "plan_name": subscription.plan.value.title()},
            )

    return {"status": "ok"}
