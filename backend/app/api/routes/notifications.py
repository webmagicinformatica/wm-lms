from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user_optional, require_role
from app.core.rate_limit import rate_limit
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.course import Course
from app.models.notifications import NotificationDelivery, NotificationKind, NotificationLog, PushSubscription
from app.models.user import Role, User
from app.schemas.notifications import (
    ReminderReport,
    ReminderRow,
    BroadcastRequest,
    NotificationLogRead,
    NotificationOverview,
    NotificationSettingsRead,
    NotificationSettingsUpdate,
    NotificationStats,
    PushPublicKey,
    PushSubscribeRequest,
    PushUnsubscribeRequest,
    SubscriberRead,
)
from app.schemas.user import NotificationPreferences, NotificationPreferencesUpdate
from app.services import notifications as svc

router = APIRouter(prefix="/api", tags=["notifications"])


# --- public: browsers subscribe / unsubscribe ------------------------------------------


@router.get("/push/public-key", response_model=PushPublicKey)
async def get_public_key(db: AsyncSession = Depends(get_db)) -> PushPublicKey:
    settings = await svc.get_notification_settings(db)
    return PushPublicKey(public_key=settings.vapid_public_key or "")


@router.post("/push/subscribe", status_code=status.HTTP_204_NO_CONTENT)
async def subscribe(
    payload: PushSubscribeRequest,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Visitors and students alike. Re-subscribing the same browser updates
    its keys, and links it to the account if they're now logged in."""
    sub = await db.scalar(select(PushSubscription).where(PushSubscription.endpoint == payload.endpoint))
    if sub is None:
        sub = PushSubscription(endpoint=payload.endpoint)
        db.add(sub)
    sub.p256dh = payload.keys.p256dh
    sub.auth = payload.keys.auth
    sub.user_agent = payload.user_agent
    sub.failure_count = 0
    if user is not None:
        sub.user_id = user.id
    await db.commit()


@router.post("/push/unsubscribe", status_code=status.HTTP_204_NO_CONTENT)
async def unsubscribe(payload: PushUnsubscribeRequest, db: AsyncSession = Depends(get_db)) -> None:
    sub = await db.scalar(select(PushSubscription).where(PushSubscription.endpoint == payload.endpoint))
    if sub is not None:
        await db.delete(sub)
        await db.commit()


# --- own preferences (student My Profile > Notifications; instructors via API) --------

_PREFERENCE_COLUMNS = {
    "reminders_push": "notify_reminders_push",
    "reminders_email": "notify_reminders_email",
    "new_courses_push": "notify_new_courses_push",
    "announcements_push": "notify_announcements_push",
    "premium_tips_email": "premium_tips_email",
    "premium_value_alerts": "premium_value_alerts",
    "premium_expiry_reminders": "premium_expiry_reminders",
}


def _preferences(user: User) -> NotificationPreferences:
    return NotificationPreferences(**{key: getattr(user, column) for key, column in _PREFERENCE_COLUMNS.items()})


@router.get("/me/notification-preferences", response_model=NotificationPreferences)
async def get_my_preferences(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT, Role.INSTRUCTOR)),
) -> NotificationPreferences:
    return _preferences(user)


@router.put("/me/notification-preferences", response_model=NotificationPreferences)
async def update_my_preferences(
    payload: NotificationPreferencesUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> NotificationPreferences:
    for key, value in payload.model_dump(exclude_none=True).items():
        setattr(user, _PREFERENCE_COLUMNS[key], value)
    await db.commit()
    await db.refresh(user)
    return _preferences(user)


@router.post(
    "/me/notifications/test",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(rate_limit("push_self_test", 5, 3600))],
)
async def send_my_test(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Push a test to the caller's own subscribed browsers."""
    has_device = await db.scalar(select(PushSubscription.id).where(PushSubscription.user_id == user.id).limit(1))
    if has_device is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Turn on notifications in this browser first, then send a test.",
        )
    await svc.send_test(db, user, path="/student/profile?tab=notifications")


# --- admin -----------------------------------------------------------------------------


async def _stats(db: AsyncSession) -> NotificationStats:
    settings = await svc.get_notification_settings(db)
    devices = await db.scalar(select(func.count(PushSubscription.id))) or 0
    signed_in = await db.scalar(
        select(func.count(PushSubscription.id)).where(PushSubscription.user_id.is_not(None))
    ) or 0
    inactive = await db.scalar(
        select(func.count(User.id)).where(*svc.away_filters(settings, datetime.now(timezone.utc)))
    ) or 0
    return NotificationStats(
        devices=devices, devices_signed_in=signed_in, devices_visitors=devices - signed_in,
        students_inactive_now=inactive,
    )


@router.get("/admin/notifications", response_model=NotificationOverview)
async def get_overview(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> NotificationOverview:
    settings = await svc.get_notification_settings(db)
    return NotificationOverview(
        settings=NotificationSettingsRead.model_validate(settings), stats=await _stats(db)
    )


@router.put("/admin/notifications", response_model=NotificationSettingsRead)
async def update_settings(
    payload: NotificationSettingsUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    settings = await svc.get_notification_settings(db)
    for field, value in payload.model_dump().items():
        setattr(settings, field, value)
    await db.commit()
    await db.refresh(settings)
    return settings


@router.get("/admin/notifications/log", response_model=Page[NotificationLogRead])
async def get_log(
    page_params: PageParams = Depends(),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[NotificationLogRead]:
    query = select(NotificationLog).order_by(NotificationLog.created_at.desc(), NotificationLog.id)
    entries, total = await paginate_scalars(db, query, page_params)
    return Page[NotificationLogRead](
        items=[NotificationLogRead.model_validate(e) for e in entries],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.post("/admin/notifications/test", response_model=NotificationLogRead)
async def send_test(
    admin: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> NotificationLog:
    has_device = await db.scalar(select(PushSubscription.id).where(PushSubscription.user_id == admin.id).limit(1))
    if has_device is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Turn on notifications in this browser first (the bell button on this page), then send a test.",
        )
    return await svc.send_test(db, admin)


@router.post("/admin/notifications/broadcast", response_model=NotificationLogRead)
async def send_broadcast(
    payload: BroadcastRequest,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NotificationLog:
    url = svc.site_url(payload.url) if payload.url.startswith("/") else payload.url
    return await svc.broadcast(db, title=payload.title, body=payload.body, url=url, admin_id=admin.id)


@router.post("/public/r/{delivery_id}")
async def open_reminder_link(delivery_id: UUID, db: AsyncSession = Depends(get_db)) -> dict:
    """A reminder's link was opened (the frontend's /r/<id> calls this):
    record the first click and return where to send them."""
    delivery = await db.get(NotificationDelivery, delivery_id)
    if delivery is None:
        return {"url": svc.site_url("/student/my-courses")}
    if delivery.clicked_at is None:
        delivery.clicked_at = datetime.now(timezone.utc)
        await db.commit()
    return {"url": delivery.target_url}


@router.get("/admin/notifications/reminders", response_model=ReminderReport)
async def reminder_report(
    days: int = Query(default=30, ge=1, le=365),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ReminderReport:
    """Are come-back reminders working? Who was reminded, who clicked, who
    came back and opened a lesson, plus who is waiting for one."""
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=days)
    settings = await svc.get_notification_settings(db)
    D = NotificationDelivery
    in_window = (D.kind == NotificationKind.INACTIVITY, D.sent_at >= since)

    async def count(*extra) -> int:
        return await db.scalar(select(func.count(D.id)).where(*in_window, *extra)) or 0

    rows = (
        await db.execute(
            select(D, User.name, User.email, Course.title)
            .join(User, User.id == D.user_id)
            .outerjoin(Course, Course.id == D.course_id)
            .where(*in_window)
            .order_by(D.sent_at.desc())
            .limit(200)
        )
    ).all()
    away = svc.away_filters(settings, now)
    return ReminderReport(
        days=days,
        reminded=await count(),
        by_push=await count(D.channel == "push"),
        by_email=await count(D.channel == "email"),
        clicked=await count(D.clicked_at.is_not(None)),
        came_back=await count(D.returned_at.is_not(None)),
        away_now=await db.scalar(select(func.count(User.id)).where(*away)) or 0,
        due_next_run=await db.scalar(
            select(func.count(User.id)).where(*svc.due_for_reminder_filters(settings, now))
        ) or 0,
        maxed_out=await db.scalar(
            select(func.count(User.id)).where(*away, User.inactivity_reminders_sent >= settings.inactivity_max_reminders)
        ) or 0,
        items=[
            ReminderRow(
                id=d.id, name=name, email=email, course_title=title, channel=d.channel,
                sent_at=d.sent_at, clicked_at=d.clicked_at, returned_at=d.returned_at,
            )
            for d, name, email, title in rows
        ],
    )


@router.post("/admin/notifications/run-reminders", response_model=NotificationLogRead | None)
async def run_reminders_now(_: User = Depends(require_role(Role.ADMIN))):
    """Run today's come-back reminders now (same rules as the daily run)."""
    return await svc.run_inactivity_reminders(force=True)


def _device_label(user_agent: str | None) -> str:
    """'Chrome on Android', 'Safari on iPhone'... from the browser's user agent."""
    ua = user_agent or ""
    browser = next(
        (label for token, label in (("Edg/", "Edge"), ("OPR/", "Opera"), ("SamsungBrowser/", "Samsung Internet"),
                                    ("Firefox/", "Firefox"), ("Chrome/", "Chrome"), ("Safari/", "Safari"))
         if token in ua),
        "Browser",
    )
    system = next(
        (label for token, label in (("Android", "Android"), ("iPhone", "iPhone"), ("iPad", "iPad"),
                                    ("Mac OS", "Mac"), ("Windows", "Windows"), ("Linux", "Linux"))
         if token in ua),
        "unknown device",
    )
    return f"{browser} on {system}"


_PUSH_SERVICES = {
    "fcm.googleapis.com": "Google (Chrome, Edge, Android)",
    "updates.push.services.mozilla.com": "Mozilla (Firefox)",
    "web.push.apple.com": "Apple (Safari)",
}


@router.get("/admin/notifications/subscribers", response_model=list[SubscriberRead])
async def list_subscribers(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> list[SubscriberRead]:
    rows = (
        await db.execute(
            select(PushSubscription, User)
            .join(User, User.id == PushSubscription.user_id, isouter=True)
            .order_by(PushSubscription.created_at.desc())
        )
    ).all()
    result = []
    for sub, user in rows:
        host = urlparse(sub.endpoint).hostname or ""
        service = next((label for domain, label in _PUSH_SERVICES.items() if host.endswith(domain)), host)
        result.append(
            SubscriberRead(
                id=sub.id,
                name=user.name if user else None,
                email=user.email if user else None,
                role=user.role.value if user else None,
                device=_device_label(sub.user_agent),
                push_service=service,
                created_at=sub.created_at,
                last_success_at=sub.last_success_at,
                failure_count=sub.failure_count or 0,
            )
        )
    return result


@router.delete("/admin/notifications/subscribers/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_subscriber(
    subscription_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    sub = await db.get(PushSubscription, subscription_id)
    if sub is not None:
        await db.delete(sub)
        await db.commit()


@router.post("/admin/reports/daily/send")
async def send_daily_report_now(
    _: User = Depends(require_role(Role.ADMIN)),
) -> dict:
    """Emails the daily report for today so far (the scheduled one covers
    yesterday) to the admin notification address."""
    from app.services.daily_report import send_report
    from app.services.site_visits import today_ist

    try:
        to = await send_report(today_ist())
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=f"Couldn't send the report: {exc}")
    if to is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Set a notification email under Mail > SMTP (Notify email) first.",
        )
    return {"sent_to": to}


@router.get("/admin/reports/daily")
async def get_daily_report_numbers(
    day: str = Query(default="today", pattern="^(today|yesterday)$"),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """The daily report's numbers for the dashboard: today so far, or all of
    yesterday (India time), each with the day before for comparison."""
    from dataclasses import asdict
    from datetime import timedelta as _td

    from app.services.daily_report import collect
    from app.services.site_visits import today_ist

    target = today_ist() - _td(days=1 if day == "yesterday" else 0)
    now = await collect(db, target)
    before = await collect(db, target - _td(days=1))
    return {"day": target.isoformat(), "current": asdict(now), "previous": asdict(before)}
