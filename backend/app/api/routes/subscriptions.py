from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.access import get_live_subscription
from app.core.deps import require_role
from app.database import get_db
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.models.user import Role, User
from app.schemas.subscription import (
    SubscriptionCheckoutRequest,
    SubscriptionCheckoutResponse,
    SubscriptionRead,
    SubscriptionVerifyRequest,
)
from app.services.mailer import trigger_email
from app.services.razorpay_client import (
    cancel_subscription as cancel_razorpay_subscription,
    create_subscription as create_razorpay_subscription,
    verify_subscription_signature,
    verify_webhook_signature,
)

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


@router.post("", response_model=SubscriptionCheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout(
    payload: SubscriptionCheckoutRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> SubscriptionCheckoutResponse:
    existing = await get_live_subscription(db, user.id)
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already subscribed")

    plan_def = await get_plan_definition(db, payload.plan)
    if plan_def is None or not plan_def.razorpay_plan_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Subscriptions are not configured yet",
        )

    razorpay_subscription = create_razorpay_subscription(
        plan_def.razorpay_plan_id, notes={"user_id": str(user.id)}
    )

    subscription = Subscription(
        user_id=user.id,
        plan=payload.plan,
        status=SubscriptionStatus.CREATED,
        source=SubscriptionSource.RAZORPAY,
        razorpay_subscription_id=razorpay_subscription["id"],
        amount=plan_def.price,
        currency=plan_def.currency,
    )
    db.add(subscription)
    await db.commit()
    await db.refresh(subscription)

    settings = get_settings()
    return SubscriptionCheckoutResponse(
        subscription_id=subscription.id,
        razorpay_subscription_id=subscription.razorpay_subscription_id,
        razorpay_key_id=settings.razorpay_key_id,
        amount=subscription.amount,
        currency=subscription.currency,
    )


TRIAL_DURATION = timedelta(days=7)


@router.post("/trial", response_model=SubscriptionRead, status_code=status.HTTP_201_CREATED)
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


@router.post("/{subscription_id}/verify", response_model=SubscriptionRead)
async def verify(
    subscription_id: UUID,
    payload: SubscriptionVerifyRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> Subscription:
    subscription = await db.get(Subscription, subscription_id)
    if subscription is None or subscription.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found")

    is_valid = verify_subscription_signature(
        payload.razorpay_subscription_id, payload.razorpay_payment_id, payload.razorpay_signature
    )
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Signature verification failed"
        )

    subscription.status = SubscriptionStatus.ACTIVE
    await db.commit()
    await db.refresh(subscription)
    trigger_email(
        "subscription_started",
        user.email,
        {
            "user_name": user.name,
            "plan_name": subscription.plan.value.title(),
            "amount": str(subscription.amount),
            "currency": subscription.currency,
        },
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
    if subscription.status not in LIVE_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Subscription is not active")

    if subscription.source == SubscriptionSource.RAZORPAY:
        cancel_razorpay_subscription(subscription.razorpay_subscription_id)
    subscription.status = SubscriptionStatus.CANCELLED
    subscription.cancelled_at = datetime.now(timezone.utc)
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
