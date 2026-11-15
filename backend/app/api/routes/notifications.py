from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user_optional, require_role
from app.database import get_db
from app.models.notifications import NotificationLog, PushSubscription
from app.models.user import Role, User
from app.schemas.notifications import (
    BroadcastRequest,
    NotificationLogRead,
    NotificationOverview,
    NotificationSettingsRead,
    NotificationSettingsUpdate,
    NotificationStats,
    PushPublicKey,
    PushSubscribeRequest,
    PushUnsubscribeRequest,
)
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


# --- admin -----------------------------------------------------------------------------


async def _stats(db: AsyncSession) -> NotificationStats:
    settings = await svc.get_notification_settings(db)
    devices = await db.scalar(select(func.count(PushSubscription.id))) or 0
    signed_in = await db.scalar(
        select(func.count(PushSubscription.id)).where(PushSubscription.user_id.is_not(None))
    ) or 0
    cutoff = datetime.now(timezone.utc) - timedelta(days=settings.inactivity_days)
    inactive = await db.scalar(
        select(func.count(User.id)).where(
            User.role == Role.STUDENT, User.last_active_at.is_not(None), User.last_active_at < cutoff
        )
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


@router.get("/admin/notifications/log", response_model=list[NotificationLogRead])
async def get_log(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> list[NotificationLog]:
    return list(
        (await db.scalars(select(NotificationLog).order_by(NotificationLog.created_at.desc()).limit(50))).all()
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


@router.post("/admin/notifications/run-reminders", response_model=NotificationLogRead | None)
async def run_reminders_now(_: User = Depends(require_role(Role.ADMIN))):
    """Run today's come-back reminders now (same rules as the daily run)."""
    return await svc.run_inactivity_reminders(force=True)
