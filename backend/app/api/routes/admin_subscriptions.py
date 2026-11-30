import csv
import io
from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.routes.subscriptions import LIVE_STATUSES, get_plan_definition
from app.core.access import get_live_subscription
from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
from app.models.user import Role, User
from app.schemas.pagination import Page
from app.schemas.subscription import (
    SubscriptionAdminRead,
    SubscriptionAdminUpdate,
    SubscriptionManualGrantRequest,
    SubscriptionPlanSummary,
    SubscriptionSummary,
)
from app.services.razorpay_client import cancel_subscription as cancel_razorpay_subscription, get_client

router = APIRouter(prefix="/api/admin/subscriptions", tags=["admin-subscriptions"])

USER_OPTION = selectinload(Subscription.user)


SUBSCRIPTION_SORT_COLUMNS = {
    "date": Subscription.created_at,
    "amount": Subscription.amount,
    "period_end": Subscription.current_period_end,
    "email": User.email,
}
EXPORT_ROW_LIMIT = 50_000


def _filtered_subscriptions(
    sub_status: SubscriptionStatus | None,
    plan: SubscriptionPlan | None,
    q: str | None,
    ids: list[UUID] | None = None,
):
    query = select(Subscription).join(User, User.id == Subscription.user_id).options(USER_OPTION)
    if sub_status is not None:
        query = query.where(Subscription.status == sub_status)
    if plan is not None:
        query = query.where(Subscription.plan == plan)
    if q:
        pattern = contains_pattern(q)
        query = query.where(
            User.email.ilike(pattern, escape=LIKE_ESCAPE) | User.name.ilike(pattern, escape=LIKE_ESCAPE)
        )
    if ids:
        query = query.where(Subscription.id.in_(ids))
    return query


@router.get("", response_model=Page[SubscriptionAdminRead])
async def list_subscriptions(
    sub_status: SubscriptionStatus | None = Query(default=None, alias="status"),
    plan: SubscriptionPlan | None = Query(default=None),
    q: str | None = Query(default=None, description="Search by user email or name"),
    sort: Literal["date", "amount", "period_end", "email"] = Query(default="date"),
    direction: Literal["asc", "desc"] = Query(default="desc", alias="dir"),
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[SubscriptionAdminRead]:
    column = SUBSCRIPTION_SORT_COLUMNS[sort]
    ordering = column.asc().nulls_last() if direction == "asc" else column.desc().nulls_last()
    query = _filtered_subscriptions(sub_status, plan, q).order_by(ordering, Subscription.id)
    subscriptions, total = await paginate_scalars(db, query, page_params)
    return Page[SubscriptionAdminRead](
        items=[SubscriptionAdminRead.from_subscription(s) for s in subscriptions],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.get("/export.csv")
async def export_subscriptions_csv(
    sub_status: SubscriptionStatus | None = Query(default=None, alias="status"),
    plan: SubscriptionPlan | None = Query(default=None),
    q: str | None = Query(default=None),
    ids: list[UUID] | None = Query(default=None, description='Only these subscriptions ("Export selected")'),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Same filters as the admin subscriptions table, every matching row
    (or just the selected `ids`), newest first."""
    query = (
        _filtered_subscriptions(sub_status, plan, q, ids)
        .order_by(Subscription.created_at.desc())
        .limit(EXPORT_ROW_LIMIT)
    )
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["Name", "Email", "Plan", "Status", "Source", "Amount", "Currency", "Period ends (UTC)",
         "Created at (UTC)", "Cancelled at (UTC)", "Razorpay subscription", "Note"]
    )
    for sub in await db.scalars(query):
        writer.writerow(
            [
                csv_cell(sub.user.name),
                csv_cell(sub.user.email),
                sub.plan.value,
                sub.status.value,
                sub.source.value,
                str(sub.amount),
                sub.currency,
                sub.current_period_end.strftime("%Y-%m-%d %H:%M") if sub.current_period_end else "",
                sub.created_at.strftime("%Y-%m-%d %H:%M"),
                sub.cancelled_at.strftime("%Y-%m-%d %H:%M") if sub.cancelled_at else "",
                csv_cell(sub.razorpay_subscription_id),
                csv_cell(sub.note),
            ]
        )
    return Response(
        content="\ufeff" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="subscriptions.csv"'},
    )


@router.get("/summary", response_model=SubscriptionSummary)
async def subscriptions_summary(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SubscriptionSummary:
    rows = (
        await db.execute(
            select(Subscription.plan, func.count(Subscription.id), func.sum(Subscription.amount))
            .where(Subscription.status == SubscriptionStatus.ACTIVE)
            .group_by(Subscription.plan)
        )
    ).all()

    by_plan = [
        SubscriptionPlanSummary(plan=row[0], active_count=row[1], mrr=row[2] or Decimal("0"))
        for row in rows
    ]
    return SubscriptionSummary(
        active_count=sum(p.active_count for p in by_plan),
        mrr=sum((p.mrr for p in by_plan), Decimal("0")),
        by_plan=by_plan,
    )


@router.post("/manual", response_model=SubscriptionAdminRead, status_code=status.HTTP_201_CREATED)
async def grant_manual_subscription(
    payload: SubscriptionManualGrantRequest,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SubscriptionAdminRead:
    target_user = await db.scalar(select(User).where(User.email == payload.email))
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    existing = await get_live_subscription(db, target_user.id)
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="User already has an active subscription"
        )

    plan_def = await get_plan_definition(db, payload.plan)
    if plan_def is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Plan not configured")

    subscription = Subscription(
        user_id=target_user.id,
        plan=payload.plan,
        status=SubscriptionStatus.ACTIVE,
        source=SubscriptionSource.MANUAL,
        razorpay_subscription_id=None,
        amount=plan_def.price,
        currency=plan_def.currency,
        granted_by_admin_id=admin.id,
        note=payload.note,
    )
    db.add(subscription)
    await db.commit()
    await db.refresh(subscription, attribute_names=["user"])
    return SubscriptionAdminRead.from_subscription(subscription)


async def _get_subscription_or_404(db: AsyncSession, subscription_id: UUID) -> Subscription:
    subscription = await db.scalar(
        select(Subscription).where(Subscription.id == subscription_id).options(USER_OPTION)
    )
    if subscription is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found")
    return subscription


@router.get("/{subscription_id}", response_model=SubscriptionAdminRead)
async def get_subscription(
    subscription_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SubscriptionAdminRead:
    subscription = await _get_subscription_or_404(db, subscription_id)
    return SubscriptionAdminRead.from_subscription(subscription)


@router.patch("/{subscription_id}", response_model=SubscriptionAdminRead)
async def admin_update_subscription(
    subscription_id: UUID,
    payload: SubscriptionAdminUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SubscriptionAdminRead:
    """Single consolidated edit -- backs the admin subscription edit page.
    Plan changes call Razorpay's edit API for RAZORPAY-sourced subscriptions
    (immediate proration via schedule_change_at=now); MANUAL-sourced ones
    just update the row. Status changes here are a raw override and don't
    touch Razorpay -- for fixing drift from a missed webhook, not for
    driving real billing state."""
    subscription = await _get_subscription_or_404(db, subscription_id)
    updates = payload.model_dump(exclude_unset=True)

    final_status = updates.get("status", subscription.status)
    new_plan = updates.get("plan")

    if new_plan is not None and new_plan != subscription.plan:
        if final_status not in LIVE_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Subscription is not active"
            )
        new_plan_def = await get_plan_definition(db, new_plan)
        if new_plan_def is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Target plan is not configured yet"
            )
        if subscription.source == SubscriptionSource.RAZORPAY:
            if not new_plan_def.razorpay_plan_id:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Target plan is not configured yet",
                )
            get_client().subscription.edit(
                subscription.razorpay_subscription_id,
                {"plan_id": new_plan_def.razorpay_plan_id, "schedule_change_at": "now"},
            )
        updates["amount"] = new_plan_def.price

    if updates.get("status") == SubscriptionStatus.CANCELLED and subscription.cancelled_at is None:
        updates["cancelled_at"] = datetime.now(timezone.utc)

    for field, value in updates.items():
        setattr(subscription, field, value)

    await db.commit()
    await db.refresh(subscription, attribute_names=["user"])
    return SubscriptionAdminRead.from_subscription(subscription)


@router.post("/{subscription_id}/cancel", response_model=SubscriptionAdminRead)
async def admin_cancel_subscription(
    subscription_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SubscriptionAdminRead:
    subscription = await _get_subscription_or_404(db, subscription_id)
    if subscription.status not in LIVE_STATUSES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Subscription is not active")

    if subscription.source == SubscriptionSource.RAZORPAY and subscription.razorpay_subscription_id:
        cancel_razorpay_subscription(subscription.razorpay_subscription_id)

    subscription.status = SubscriptionStatus.CANCELLED
    subscription.cancelled_at = datetime.now(timezone.utc)
    if subscription.autopay_state is not None:
        # Premium auto-pay cancelled together with the access (the Razorpay
        # mandate was cancelled above). "Cancel auto-pay" on Admin > Premium
        # stops payments but keeps the paid time instead.
        subscription.autopay_state = "cancelled" if subscription.autopay_state != "abandoned" else "abandoned"
        subscription.autopay_next_charge_at = None
    await db.commit()
    await db.refresh(subscription, attribute_names=["user"])
    return SubscriptionAdminRead.from_subscription(subscription)
