"""Premium passes (app/services/premium.py).

GET  /api/premium          plan, prices and the caller's status
POST /api/premium/order    buy a 30- or 365-day pass (verify via /api/orders/{id}/verify)
POST /api/premium/autopay          start monthly auto-pay: a Razorpay subscription for Checkout (P7)
POST /api/premium/autopay/verify   the Checkout response: verify and grant the first month
POST /api/premium/autopay/cancel   stop future payments, keep the paid time
GET  /api/premium/getting-started          the dashboard's first-steps checklist
POST /api/premium/getting-started/dismiss  hide it for good
"""

from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import get_current_user_optional, require_role
from app.database import get_db
from app.models.course import Course, CourseStatus
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus
from app.models.user import Role, User
from app.schemas.order import OrderCreateResponse
from app.services.career_profile import extras_needed, get_career_profile
from app.services.premium import PERIODS, pass_price, premium_plan, premium_subscription
from app.services.premium_autopay import (
    AutopayError,
    autopay_available,
    autopay_info,
    cancel_autopay,
    confirm_checkout,
    start_autopay,
)
from app.services.premium_notifications import getting_started
from app.services.razorpay_client import create_order_async as create_razorpay_order
from app.services.site_features import ensure_store_open_or_member, get_site_features

router = APIRouter(prefix="/api/premium", tags=["premium"])


class AutopayStatus(BaseModel):
    """The caller's auto-pay, while it has a mandate or paid time left.
    state: active | pending | halted (a payment failed) | cancelled | completed."""

    state: str
    amount: Decimal
    currency: str
    paid_until: datetime | None
    next_charge_at: datetime | None


class PremiumStatus(BaseModel):
    enabled: bool
    name: str = "Premium"
    # "Title: description", optionally ending in "(coming soon)".
    features: list[str] = []
    monthly_price: Decimal
    yearly_price: Decimal
    currency: str = "INR"
    active: bool
    active_until: datetime | None = None
    is_admin: bool = False
    # Premium learners are walked through onboarding once (app/api/routes/onboarding.py).
    onboarding_done: bool = False
    onboarding_completed: bool = False
    # Finished onboarding before the P4-01 fields: the one-time "Complete your profile" card.
    onboarding_extras_needed: bool = False
    # Monthly auto-pay (P7) can be offered: Premium on and Razorpay set up.
    autopay_available: bool = False
    autopay: AutopayStatus | None = None
    # Published courses Premium opens (Phase 9a: "every course included").
    course_count: int = 0


class AutopayStart(BaseModel):
    subscription_id: str
    key_id: str
    amount: Decimal
    currency: str
    name: str


class AutopayVerify(BaseModel):
    razorpay_payment_id: str = Field(min_length=1, max_length=64)
    razorpay_subscription_id: str = Field(min_length=1, max_length=64)
    razorpay_signature: str = Field(min_length=1, max_length=512)


class PremiumOrderRequest(BaseModel):
    period: str


@router.get("", response_model=PremiumStatus)
async def premium_status(
    user: User | None = Depends(get_current_user_optional), db: AsyncSession = Depends(get_db)
) -> PremiumStatus:
    features = await get_site_features(db)
    plan = await premium_plan(db)
    sub = await premium_subscription(db, user.id) if user else None
    is_admin = bool(user and user.role == Role.ADMIN)
    career = await get_career_profile(db, user.id) if user else None
    autopay = await autopay_info(db, user.id) if user else None
    return PremiumStatus(
        autopay_available=features.premium_enabled and await autopay_available(db),
        autopay=AutopayStatus(
            state=autopay.state,
            amount=autopay.amount,
            currency=autopay.currency,
            paid_until=autopay.paid_until,
            next_charge_at=autopay.next_charge_at,
        )
        if autopay
        else None,
        onboarding_done=bool(career and (career.completed_at or career.skipped_at)),
        onboarding_completed=bool(career and career.completed_at),
        onboarding_extras_needed=extras_needed(career),
        enabled=features.premium_enabled,
        name=plan.name if plan else "Premium",
        features=list(plan.features or []) if plan else [],
        monthly_price=pass_price(plan, "monthly"),
        yearly_price=pass_price(plan, "yearly"),
        active=is_admin or sub is not None,
        active_until=sub.current_period_end if sub else None,
        is_admin=is_admin,
        course_count=await _included_course_count(db),
    )


async def _included_course_count(db: AsyncSession) -> int:
    return await db.scalar(
        select(func.count(Course.id)).where(
            Course.status == CourseStatus.PUBLISHED,
            Course.included_in_subscription.is_(True),
        )
    ) or 0


@router.post("/order", response_model=OrderCreateResponse, status_code=201)
async def order_premium(
    payload: PremiumOrderRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> OrderCreateResponse:
    await ensure_store_open_or_member(db, user)  # P6-26
    features = await get_site_features(db)
    if not features.premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Premium isn't available yet.")
    if payload.period not in PERIODS:
        raise HTTPException(status_code=422, detail="period must be 'monthly' or 'yearly'")
    price = pass_price(await premium_plan(db), payload.period)
    order = Order(
        user_id=user.id,
        amount=price,
        currency="INR",
        status=OrderStatus.CREATED,
        payment_method=PaymentMethod.RAZORPAY,
        premium_days=PERIODS[payload.period],
    )
    db.add(order)
    await db.flush()
    razorpay_order = await create_razorpay_order(int(price * 100), "INR", receipt=str(order.id))
    db.add(
        RazorpayPayment(
            order_id=order.id,
            razorpay_order_id=razorpay_order["id"],
            status=RazorpayPaymentStatus.CREATED,
            raw_payload=razorpay_order,
        )
    )
    await db.commit()
    return OrderCreateResponse(
        status="pending",
        order_id=order.id,
        amount=order.amount,
        currency=order.currency,
        razorpay_order_id=razorpay_order["id"],
        razorpay_key_id=get_settings().razorpay_key_id,
    )


# --- Monthly auto-pay (P7, app/services/premium_autopay.py) ---------------------------


def _autopay_http(exc: AutopayError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.detail)


@router.post("/autopay", response_model=AutopayStart, status_code=201)
async def start_premium_autopay(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AutopayStart:
    await ensure_store_open_or_member(db, user)  # P6-26
    features = await get_site_features(db)
    if not features.premium_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Premium isn't available yet.")
    try:
        started = await start_autopay(db, user)
    except AutopayError as exc:
        raise _autopay_http(exc) from exc
    return AutopayStart(**started)


@router.post("/autopay/verify", response_model=PremiumStatus)
async def verify_premium_autopay(
    payload: AutopayVerify,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> PremiumStatus:
    try:
        await confirm_checkout(
            db, user, payload.razorpay_subscription_id, payload.razorpay_payment_id, payload.razorpay_signature
        )
    except AutopayError as exc:
        raise _autopay_http(exc) from exc
    return await premium_status(user, db)


@router.post("/autopay/cancel", response_model=PremiumStatus)
async def cancel_premium_autopay(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> PremiumStatus:
    try:
        # Every mandate the learner has (normally one) is cancelled.
        await cancel_autopay(db, user.id)
    except AutopayError as exc:
        raise _autopay_http(exc) from exc
    return await premium_status(user, db)


# --- Getting started checklist (student dashboard) --------------------------------------


class GettingStartedStep(BaseModel):
    key: str
    label: str
    hint: str
    href: str
    done: bool


class GettingStarted(BaseModel):
    # False when the card should not show: not a member, dismissed, or all done.
    show: bool
    steps: list[GettingStartedStep] = []


@router.get("/getting-started", response_model=GettingStarted)
async def getting_started_checklist(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> GettingStarted:
    """The five first steps for a Premium member, from their real data.
    Hidden for admins, non-members, once dismissed, and once every step is done."""
    if user.role == Role.ADMIN or user.premium_checklist_dismissed_at is not None:
        return GettingStarted(show=False)
    if not (await get_site_features(db)).premium_enabled or await premium_subscription(db, user.id) is None:
        return GettingStarted(show=False)
    steps = [GettingStartedStep(**s) for s in await getting_started(db, user)]
    return GettingStarted(show=not all(s.done for s in steps), steps=steps)


@router.post("/getting-started/dismiss", status_code=status.HTTP_204_NO_CONTENT)
async def dismiss_getting_started(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> None:
    if user.premium_checklist_dismissed_at is None:
        user.premium_checklist_dismissed_at = datetime.now(timezone.utc)
        await db.commit()
