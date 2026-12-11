from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import encrypt_secret
from app.core.deps import require_role
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.email import EmailLog, EmailTrigger, SmtpSettings
from app.models.user import Role, User
from app.schemas.email import (
    EmailLogRead,
    EmailTriggerRead,
    EmailTriggerTestRequest,
    EmailTriggerUpdate,
    SmtpSettingsRead,
    SmtpSettingsUpdate,
    SmtpTestRequest,
)
from app.services.mailer import get_notify_email, send_email, send_trigger_test
from app.services import azure_email

router = APIRouter(prefix="/api/admin/mail", tags=["admin-mail"])


async def _get_smtp_row(db: AsyncSession) -> SmtpSettings:
    settings = await db.scalar(select(SmtpSettings).limit(1))
    if settings is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="SMTP settings not found")
    return settings


def _to_smtp_read(settings: SmtpSettings) -> SmtpSettingsRead:
    return SmtpSettingsRead(
        provider=settings.provider,
        host=settings.host,
        port=settings.port,
        username=settings.username,
        has_password=bool(settings.encrypted_password),
        encryption=settings.encryption,
        from_email=settings.from_email,
        from_name=settings.from_name,
        notify_email=settings.notify_email,
        is_active=settings.is_active,
        updated_at=settings.updated_at,
    )


@router.get("/provider")
async def get_mail_provider(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Which channel sends site email when Azure is configured (in admin or
    by environment; it then takes priority over Gmail/SMTP), so the admin
    pages can say so.
    `reply_to` is the address Azure actually sets as reply-to (same lookup
    as the mailer), so the page never guesses it."""
    reply_to = await get_notify_email(db)
    config = await azure_email.resolve_config(db)
    if config is not None:
        return {"provider": "azure", "sender": config.sender, "source": config.source, "reply_to": reply_to}
    return {"provider": None, "sender": None, "source": None, "reply_to": reply_to}


@router.get("/smtp", response_model=SmtpSettingsRead)
async def get_smtp_settings(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SmtpSettingsRead:
    return _to_smtp_read(await _get_smtp_row(db))


@router.put("/smtp", response_model=SmtpSettingsRead)
async def update_smtp_settings(
    payload: SmtpSettingsUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SmtpSettingsRead:
    settings = await _get_smtp_row(db)
    updates = payload.model_dump(exclude_unset=True)

    password = updates.pop("password", None)
    if password:
        settings.encrypted_password = encrypt_secret(password)

    for field, value in updates.items():
        setattr(settings, field, value)

    await db.commit()
    await db.refresh(settings)
    return _to_smtp_read(settings)


@router.post("/smtp/test", status_code=status.HTTP_204_NO_CONTENT)
async def test_smtp_settings(
    payload: SmtpTestRequest,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    try:
        await send_email(
            payload.to_email,
            "WebMagic Informatica — mail test",
            "<p>This is a test email from your WebMagic Informatica admin panel. If you received this, your outbound mail settings are working.</p>",
            trigger_key="smtp_test",
            admin_test=True,
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("/triggers", response_model=list[EmailTriggerRead])
async def list_triggers(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[EmailTrigger]:
    return list(await db.scalars(select(EmailTrigger).order_by(EmailTrigger.label)))


async def _get_trigger_or_404(db: AsyncSession, key: str) -> EmailTrigger:
    trigger = await db.scalar(select(EmailTrigger).where(EmailTrigger.key == key))
    if trigger is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trigger not found")
    return trigger


@router.get("/triggers/{key}", response_model=EmailTriggerRead)
async def get_trigger(
    key: str,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> EmailTrigger:
    return await _get_trigger_or_404(db, key)


@router.patch("/triggers/{key}", response_model=EmailTriggerRead)
async def update_trigger(
    key: str,
    payload: EmailTriggerUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> EmailTrigger:
    trigger = await _get_trigger_or_404(db, key)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(trigger, field, value)
    await db.commit()
    await db.refresh(trigger)
    return trigger


@router.post("/triggers/{key}/test", status_code=status.HTTP_204_NO_CONTENT)
async def test_trigger(
    key: str,
    payload: EmailTriggerTestRequest,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    try:
        await send_trigger_test(key, payload.to_email, db)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("/logs", response_model=Page[EmailLogRead])
async def list_logs(
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[EmailLogRead]:
    query = select(EmailLog).order_by(EmailLog.created_at.desc(), EmailLog.id)
    logs, total = await paginate_scalars(db, query, page_params)
    return Page[EmailLogRead](
        items=[EmailLogRead.model_validate(log) for log in logs],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )
