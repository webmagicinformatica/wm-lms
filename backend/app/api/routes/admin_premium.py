"""Admin > Premium: one place for Premium Career passes (P3-01).

GET  /api/admin/premium/members                  one row per learner who has (or had) a Premium pass,
                                                 with status, period, days left, source and onboarding;
                                                 filters active / expiring / expired / all, search, sort, pages
GET  /api/admin/premium/members/export.csv       same filters, every matching row
POST /api/admin/premium/grant                    give Premium by hand (30 days, 1 year or no end date)
POST /api/admin/premium/members/{user_id}/extend add 30 or 365 days
POST /api/admin/premium/members/{subscription_id}/cancel-autopay
                                                 stop a member's monthly auto-pay (P7): no more payments,
                                                 Premium stays until the paid-until date
GET  /api/admin/premium/revenue                  Premium pass sales from paid orders (prepaid passes,
                                                 never "MRR": they don't renew)

Cancel reuses POST /api/admin/subscriptions/{id}/cancel. A learner can have
several PREMIUM rows over time (a pass that ran out, then a new one); the
"current" row is the live one, else the one that ended last.
"""

import csv
import io
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import get_live_subscription
from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.models.career_profile import CareerProfile
from app.models.cv_profile import CvProfile
from app.models.order import Order, OrderStatus
from app.models.premium_autopay import PremiumAutopayCharge
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
from app.models.user import Role, User
from app.services.career_profile import describe
from app.services.premium import held_premium_clause, premium_subscription
from app.services.premium_autopay import AutopayError, autopay_order_ids, cancel_autopay
from app.services.premium_notifications import on_premium_granted

router = APIRouter(prefix="/api/admin/premium", tags=["admin-premium"])

SITE_TIMEZONE = "Asia/Kolkata"  # months are counted in India time, like the admin dashboard
EXPIRING_DAYS = 7
EXPORT_ROW_LIMIT = 50_000

MemberStatus = Literal["active", "expiring", "expired", "cancelled"]
MemberFilter = Literal["active", "expiring", "expired", "all"]
Period = Literal["30-day", "1-year", "auto-pay", "custom"]
AutopayState = Literal["active", "pending", "halted", "cancelled", "completed"]
Onboarding = Literal["done", "skipped", "started", "not_started"]


class MemberRead(BaseModel):
    subscription_id: str
    user_id: str
    name: str
    email: str
    phone: str | None
    status: MemberStatus
    period: Period
    total_days: int | None  # length from start to end; None = no end date
    started: datetime
    ends: datetime | None
    cancelled_at: datetime | None
    days_left: int | None  # None = no end date; 0 once ended
    source: Literal["paid", "granted"]
    passes_bought: int
    onboarding: Onboarding
    target_roles: list[str]
    summary: str
    has_cv: bool
    note: str | None
    # Monthly auto-pay (P7): its state on this row (None for a pass), the next
    # debit while it's on, and how many monthly payments it has taken.
    autopay: AutopayState | None = None
    next_charge_at: datetime | None = None
    autopay_payments: int = 0


class MemberCounts(BaseModel):
    all: int
    active: int  # live, including the ones expiring soon
    expiring: int  # live and ending within 7 days
    expired: int  # ran out or cancelled


class MemberPage(BaseModel):
    items: list[MemberRead]
    total: int
    page: int
    page_size: int
    counts: MemberCounts


class GrantRequest(BaseModel):
    email: EmailStr
    days: Literal[30, 365] | None = Field(default=None, description="None = no end date")
    note: str | None = Field(default=None, max_length=400)


class ExtendRequest(BaseModel):
    days: Literal[30, 365]


class ExtendResponse(BaseModel):
    user_id: str
    ends: datetime


class MoneyCount(BaseModel):
    amount: Decimal
    count: int


class RevenueMonth(BaseModel):
    month: str  # YYYY-MM
    label: str  # "Nov 2026"
    amount: Decimal
    count: int
    monthly_count: int
    yearly_count: int
    autopay_count: int = 0


class RevenueMix(BaseModel):
    period: Period
    amount: Decimal
    count: int


class PremiumRevenue(BaseModel):
    currency: str
    this_month: MoneyCount
    last_month: MoneyCount
    last_12_months: MoneyCount
    all_time: MoneyCount
    by_month: list[RevenueMonth]
    mix: list[RevenueMix]
    active_members: int
    expiring_7d: int
    buyers: int
    repeat_buyers: int


# ---------- helpers ----------


def _live(now: datetime):
    return and_(
        Subscription.status == SubscriptionStatus.ACTIVE,
        or_(Subscription.current_period_end.is_(None), Subscription.current_period_end > now),
    )


def _expiring(now: datetime):
    return and_(
        Subscription.status == SubscriptionStatus.ACTIVE,
        Subscription.current_period_end.is_not(None),
        Subscription.current_period_end > now,
        Subscription.current_period_end <= now + timedelta(days=EXPIRING_DAYS),
    )


def _current_rows(now: datetime):
    """Subquery of each learner's current PREMIUM row id."""
    ranked = (
        select(
            Subscription.id.label("id"),
            func.row_number()
            .over(
                partition_by=Subscription.user_id,
                order_by=(
                    # A live pass first (an open-ended one before a dated one,
                    # like premium_subscription()); otherwise the pass that
                    # actually ended last: when it was cancelled, else its end.
                    case((_live(now), 0), else_=1),
                    case((_live(now), Subscription.current_period_end), else_=None).desc().nulls_first(),
                    func.coalesce(
                        Subscription.cancelled_at, Subscription.current_period_end, Subscription.created_at
                    ).desc(),
                    Subscription.created_at.desc(),
                ),
            )
            .label("rn"),
        )
        # An auto-pay checkout that was never paid (P7) gave no Premium.
        .where(Subscription.plan == SubscriptionPlan.PREMIUM, held_premium_clause())
        .subquery()
    )
    return select(ranked.c.id).where(ranked.c.rn == 1)


def _search(query, q: str | None):
    """Narrows a query that joins User to learners whose name or email matches `q`."""
    if q and q.strip():
        pattern = contains_pattern(q.strip())
        query = query.where(User.email.ilike(pattern, escape=LIKE_ESCAPE) | User.name.ilike(pattern, escape=LIKE_ESCAPE))
    return query


def _members_query(now: datetime, show: MemberFilter, q: str | None):
    query = (
        select(Subscription)
        .join(User, User.id == Subscription.user_id)
        .where(Subscription.id.in_(_current_rows(now)))
        .options(selectinload(Subscription.user))
    )
    if show == "active":
        query = query.where(_live(now))
    elif show == "expiring":
        query = query.where(_expiring(now))
    elif show == "expired":
        query = query.where(~_live(now))
    return _search(query, q)


async def _counts(db: AsyncSession, now: datetime, q: str | None = None) -> MemberCounts:
    """Filter-chip counts, narrowed by the same search as the list."""
    query = (
        select(
            func.count(Subscription.id),
            func.count(Subscription.id).filter(_live(now)),
            func.count(Subscription.id).filter(_expiring(now)),
        )
        .join(User, User.id == Subscription.user_id)
        .where(Subscription.id.in_(_current_rows(now)))
    )
    row = (await db.execute(_search(query, q))).one()
    total, active, expiring = row
    return MemberCounts(all=total, active=active, expiring=expiring, expired=total - active)


def _period_label(days: int | None) -> Period:
    if days is None:
        return "custom"
    if 29 <= days <= 31:
        return "30-day"
    if 364 <= days <= 366:
        return "1-year"
    return "custom"


def _paid_premium_orders():
    return select(Order).where(Order.status == OrderStatus.PAID, Order.premium_days.is_not(None))


async def _to_members(db: AsyncSession, subs: list[Subscription], now: datetime) -> list[MemberRead]:
    ids = [s.user_id for s in subs]
    if not ids:
        return []
    careers = {c.user_id: c for c in await db.scalars(select(CareerProfile).where(CareerProfile.user_id.in_(ids)))}
    cvs = set(await db.scalars(select(CvProfile.user_id).where(CvProfile.user_id.in_(ids))))
    orders: dict[UUID, list[Order]] = {}
    all_orders = list(
        await db.scalars(
            _paid_premium_orders().where(Order.user_id.in_(ids)).order_by(func.coalesce(Order.paid_at, Order.created_at).desc())
        )
    )
    # Auto-pay months are payments, not passes bought (P7).
    autopay_orders = await autopay_order_ids(db, [o.id for o in all_orders])
    for order in all_orders:
        if order.id not in autopay_orders:
            orders.setdefault(order.user_id, []).append(order)
    autopay_payments = dict(
        (
            await db.execute(
                select(PremiumAutopayCharge.subscription_id, func.count(PremiumAutopayCharge.id))
                .where(PremiumAutopayCharge.subscription_id.in_([s.id for s in subs]))
                .group_by(PremiumAutopayCharge.subscription_id)
            )
        ).all()
    )

    out: list[MemberRead] = []
    for s in subs:
        end = s.current_period_end
        live = s.status == SubscriptionStatus.ACTIVE and (end is None or end > now)
        if not live:
            state: MemberStatus = "cancelled" if s.status == SubscriptionStatus.CANCELLED else "expired"
        elif end is not None and end <= now + timedelta(days=EXPIRING_DAYS):
            state = "expiring"
        else:
            state = "active"
        user_orders = orders.get(s.user_id, [])
        # Orders paid while this pass existed (a purchase extends the live pass);
        # a pass that has ended doesn't claim orders paid after it ended.
        ended_at = None if live else (s.cancelled_at or end)
        row_orders = [
            o
            for o in user_orders
            if (o.paid_at or o.created_at) >= s.created_at - timedelta(minutes=5)
            and (ended_at is None or (o.paid_at or o.created_at) <= ended_at + timedelta(minutes=5))
        ]
        total_days = round((end - s.created_at).total_seconds() / 86400) if end else None
        # The latest pass bought names the period; otherwise the pass's own length.
        period = (
            "auto-pay"
            if s.autopay_state is not None
            else _period_label(row_orders[0].premium_days if row_orders else total_days)
        )
        if not live:
            days_left = 0
        elif end is None:
            days_left = None
        else:
            days_left = max(0, (end - now).days + (1 if (end - now).seconds else 0))
        career = careers.get(s.user_id)
        onboarding: Onboarding = (
            "done"
            if career and career.completed_at
            else "skipped"
            if career and career.skipped_at
            else "started"
            if career and career.answers
            else "not_started"
        )
        out.append(
            MemberRead(
                subscription_id=str(s.id),
                user_id=str(s.user_id),
                name=s.user.name,
                email=s.user.email,
                phone=s.user.phone_number,
                status=state,
                period=period,
                total_days=total_days,
                started=s.created_at,
                ends=end,
                cancelled_at=s.cancelled_at if state == "cancelled" else None,
                days_left=days_left,
                source="paid" if s.source == SubscriptionSource.RAZORPAY or row_orders else "granted",
                passes_bought=len(user_orders),
                onboarding=onboarding,
                target_roles=list((career.answers or {}).get("target_roles", [])) if career else [],
                summary=describe(career.answers) if career else "",
                has_cv=s.user_id in cvs,
                note=s.note,
                autopay=s.autopay_state if s.autopay_state in AUTOPAY_STATES else None,
                next_charge_at=s.autopay_next_charge_at if s.autopay_state == "active" and live else None,
                autopay_payments=autopay_payments.get(s.id, 0),
            )
        )
    return out


SORT_COLUMNS = {
    "started": Subscription.created_at,
    "ends": Subscription.current_period_end,
    "email": User.email,
}


# ---------- members ----------


@router.get("/members", response_model=MemberPage)
async def list_members(
    show: MemberFilter = Query(default="all"),
    q: str | None = Query(default=None, description="Search by name or email"),
    sort: Literal["started", "ends", "email"] = Query(default="started"),
    direction: Literal["asc", "desc"] = Query(default="desc", alias="dir"),
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> MemberPage:
    now = datetime.now(timezone.utc)
    column = SORT_COLUMNS[sort]
    ordering = column.asc().nulls_last() if direction == "asc" else column.desc().nulls_last()
    query = _members_query(now, show, q).order_by(ordering, Subscription.id)
    subs, total = await paginate_scalars(db, query, page_params)
    return MemberPage(
        items=await _to_members(db, subs, now),
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
        counts=await _counts(db, now, q),
    )


STATUS_LABELS = {"active": "Active", "expiring": "Expiring soon", "expired": "Expired", "cancelled": "Cancelled"}
AUTOPAY_STATES = ("active", "pending", "halted", "cancelled", "completed")
AUTOPAY_LABELS = {
    "active": "On",
    "pending": "Payment failed, retrying",
    "halted": "Payment failed",
    "cancelled": "Cancelled",
    "completed": "Ended",
}
ONBOARDING_LABELS = {"done": "Done", "skipped": "Skipped", "started": "Started", "not_started": "Not started"}


@router.get("/members/export.csv")
async def export_members_csv(
    show: MemberFilter = Query(default="all"),
    q: str | None = Query(default=None),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    now = datetime.now(timezone.utc)
    query = _members_query(now, show, q).order_by(Subscription.created_at.desc()).limit(EXPORT_ROW_LIMIT)
    members = await _to_members(db, list(await db.scalars(query)), now)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["Name", "Email", "Phone", "Status", "Period", "Started (UTC)", "Ends (UTC)", "Days left", "Source",
         "Passes bought", "Auto-pay", "Next charge (UTC)", "Onboarding", "Target roles", "Has CV", "Note"]
    )
    for m in members:
        writer.writerow(
            [
                csv_cell(m.name),
                csv_cell(m.email),
                csv_cell(m.phone),
                STATUS_LABELS[m.status],
                m.period,
                m.started.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M"),
                (m.cancelled_at or m.ends).astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M")
                if (m.cancelled_at or m.ends)
                else "No end date",
                "" if m.days_left is None else m.days_left,
                "Paid" if m.source == "paid" else "Granted",
                m.passes_bought,
                AUTOPAY_LABELS.get(m.autopay or "", ""),
                m.next_charge_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M") if m.next_charge_at else "",
                ONBOARDING_LABELS[m.onboarding],
                csv_cell(", ".join(m.target_roles)),
                "Yes" if m.has_cv else "No",
                csv_cell(m.note),
            ]
        )
    return Response(
        content="﻿" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="premium-members.csv"'},
    )


def _audit_note(existing: str | None, text: str) -> str:
    note = f"{existing}; {text}" if existing else text
    return note[-500:]


@router.post("/grant", response_model=MemberRead, status_code=status.HTTP_201_CREATED)
async def grant_premium(
    payload: GrantRequest,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> MemberRead:
    """Gives Premium by hand: a MANUAL pass of 30 days, 1 year or no end date.
    Learners who already have a live pass are extended instead (see /extend)."""
    target = await db.scalar(select(User).where(func.lower(User.email) == payload.email.lower()))
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No account with that email.")
    current = await premium_subscription(db, target.id)
    if current is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This learner already has Premium. Use Extend on their row instead.",
        )
    if await get_live_subscription(db, target.id) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This learner has a live monthly subscription. Cancel it first.",
        )
    now = datetime.now(timezone.utc)
    sub = Subscription(
        user_id=target.id,
        plan=SubscriptionPlan.PREMIUM,
        status=SubscriptionStatus.ACTIVE,
        source=SubscriptionSource.MANUAL,
        amount=Decimal("0"),
        currency="INR",
        current_period_end=now + timedelta(days=payload.days) if payload.days else None,
        granted_by_admin_id=admin.id,
        note=(payload.note or "").strip() or None,
    )
    db.add(sub)
    await db.commit()
    await db.refresh(sub, attribute_names=["user"])
    await on_premium_granted(db, target, sub, renewed=False, days=payload.days, stamp=now.strftime("%Y%m%d%H%M%S"))
    return (await _to_members(db, [sub], now))[0]


@router.post("/members/{subscription_id}/cancel-autopay", response_model=MemberRead)
async def cancel_member_autopay(
    subscription_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> MemberRead:
    """Stops a member's monthly auto-pay (cancels the Razorpay subscription)
    and keeps their Premium until the date they've paid for. "Cancel pass"
    (POST /api/admin/subscriptions/{id}/cancel) ends access now instead."""
    sub = await db.scalar(
        select(Subscription).where(Subscription.id == subscription_id).options(selectinload(Subscription.user))
    )
    if sub is None or sub.autopay_state is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No auto-pay found for this member.")
    try:
        await cancel_autopay(db, sub.user_id)
    except AutopayError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    await db.refresh(sub, attribute_names=["user"])
    return (await _to_members(db, [sub], datetime.now(timezone.utc)))[0]


@router.post("/members/{user_id}/extend", response_model=ExtendResponse)
async def extend_premium(
    user_id: UUID,
    payload: ExtendRequest,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ExtendResponse:
    """Adds days to the learner's live pass (from its end date, so nothing is
    lost), or, if their pass has run out or was cancelled, starts a new
    granted pass of that length today."""
    target = await db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    now = datetime.now(timezone.utc)
    stamp = f"+{payload.days} days by {admin.email} on {now:%Y-%m-%d}"
    current = await premium_subscription(db, user_id)
    if current is not None:
        # Locked and re-read: an auto-pay payment may be extending this row now.
        current = await db.scalar(
            select(Subscription)
            .where(Subscription.id == current.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        if current.current_period_end is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="This pass has no end date, so there is nothing to extend."
            )
        current.current_period_end = max(current.current_period_end, now) + timedelta(days=payload.days)
        current.note = _audit_note(current.note, stamp)
        sub = current
    else:
        had_premium = await db.scalar(
            select(Subscription.id).where(Subscription.user_id == user_id, Subscription.plan == SubscriptionPlan.PREMIUM).limit(1)
        )
        if had_premium is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="This learner has never had Premium. Use Grant instead."
            )
        sub = Subscription(
            user_id=user_id,
            plan=SubscriptionPlan.PREMIUM,
            status=SubscriptionStatus.ACTIVE,
            source=SubscriptionSource.MANUAL,
            amount=Decimal("0"),
            currency="INR",
            current_period_end=now + timedelta(days=payload.days),
            granted_by_admin_id=admin.id,
            note=f"Renewed by admin: {stamp}",
        )
        db.add(sub)
    await db.commit()
    assert sub.current_period_end is not None
    await on_premium_granted(
        db, target, sub, renewed=current is not None, days=payload.days, stamp=now.strftime("%Y%m%d%H%M%S")
    )
    return ExtendResponse(user_id=str(user_id), ends=sub.current_period_end)


# ---------- revenue ----------


def _month_key(dt: datetime, tz: ZoneInfo) -> str:
    return dt.astimezone(tz).strftime("%Y-%m")


@router.get("/revenue", response_model=PremiumRevenue)
async def premium_revenue(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> PremiumRevenue:
    """Premium pass sales only: PAID orders that carry premium_days. Mock-test
    pack and course sales are in Admin > Orders."""
    tz = ZoneInfo(SITE_TIMEZONE)
    now = datetime.now(timezone.utc)
    local = now.astimezone(tz)

    # The last 12 months, oldest first, ending with this month.
    months: list[tuple[int, int]] = []
    year, month = local.year, local.month
    for _ in range(12):
        months.append((year, month))
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    months.reverse()
    buckets = {
        f"{y:04d}-{m:02d}": RevenueMonth(
            month=f"{y:04d}-{m:02d}",
            label=datetime(y, m, 1).strftime("%b %Y"),
            amount=Decimal("0"),
            count=0,
            monthly_count=0,
            yearly_count=0,
        )
        for y, m in months
    }
    this_key = f"{months[-1][0]:04d}-{months[-1][1]:02d}"
    last_key = f"{months[-2][0]:04d}-{months[-2][1]:02d}"

    paid_at = func.coalesce(Order.paid_at, Order.created_at)
    rows = (
        await db.execute(
            select(
                Order.user_id,
                Order.premium_days,
                Order.amount,
                Order.currency,
                paid_at,
                PremiumAutopayCharge.id.is_not(None),
            )
            .outerjoin(PremiumAutopayCharge, PremiumAutopayCharge.order_id == Order.id)
            .where(Order.status == OrderStatus.PAID, Order.premium_days.is_not(None))
        )
    ).all()

    all_time = MoneyCount(amount=Decimal("0"), count=0)
    mix = {p: RevenueMix(period=p, amount=Decimal("0"), count=0) for p in ("auto-pay", "30-day", "1-year", "custom")}
    per_user: dict[UUID, int] = {}
    currency = "INR"
    for user_id, days, amount, cur, when, is_autopay in rows:
        amount = amount or Decimal("0")
        currency = cur or currency
        all_time.amount += amount
        all_time.count += 1
        per_user[user_id] = per_user.get(user_id, 0) + 1
        bucket = buckets.get(_month_key(when, tz))
        if bucket is not None:
            period = "auto-pay" if is_autopay else _period_label(days)
            bucket.amount += amount
            bucket.count += 1
            bucket.monthly_count += period == "30-day"
            bucket.yearly_count += period == "1-year"
            bucket.autopay_count += period == "auto-pay"
            mix[period].amount += amount
            mix[period].count += 1

    by_month = list(buckets.values())
    counts = await _counts(db, now)
    return PremiumRevenue(
        currency=currency,
        this_month=MoneyCount(amount=buckets[this_key].amount, count=buckets[this_key].count),
        last_month=MoneyCount(amount=buckets[last_key].amount, count=buckets[last_key].count),
        last_12_months=MoneyCount(amount=sum((b.amount for b in by_month), Decimal("0")), count=sum(b.count for b in by_month)),
        all_time=all_time,
        by_month=by_month,
        mix=[m for m in mix.values() if m.period not in ("custom", "auto-pay") or m.count],
        active_members=counts.active,
        expiring_7d=counts.expiring,
        buyers=len(per_user),
        repeat_buyers=sum(1 for n in per_user.values() if n > 1),
    )
