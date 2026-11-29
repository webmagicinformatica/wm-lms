"""Admin > Email sending: Azure Communication Services settings.

The admin row (acs_email_settings) overrides the ACS_EMAIL_* environment
variables while it is switched on; "Use server settings" switches it off.
The access key is write-only: stored encrypted, shown back only as its last
4 characters, never logged and never echoed in an error."""

import asyncio
import uuid
import binascii
import base64
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field, ValidationError, field_validator
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import decrypt_secret, encrypt_secret
from app.core.deps import require_role
from app.database import get_db
from app.models.email import AcsEmailSettings, EmailLog, EmailLogStatus
from app.models.user import Role, User
from app.services import azure_email
from app.services.email_layout import wrap_email
from app.services.mailer import get_notify_email

router = APIRouter(prefix="/api/admin/mail/acs", tags=["admin-mail"])


class AcsActive(BaseModel):
    endpoint: str
    sender: str
    auth_mode: str


class AcsAdminRead(BaseModel):
    endpoint: str
    sender: str
    auth_mode: str
    has_key: bool
    key_hint: str | None
    is_enabled: bool
    # Saved values are usable (False e.g. in access-key mode with no readable key).
    complete: bool
    updated_at: datetime | None
    updated_by: str | None


class AcsServerRead(BaseModel):
    endpoint: str
    sender: str


class AcsRead(BaseModel):
    source: str  # "admin" | "server" | "none"
    active: AcsActive | None
    admin: AcsAdminRead | None
    server: AcsServerRead | None


class AcsWrite(BaseModel):
    endpoint: str = Field(max_length=255)
    sender: str = Field(max_length=255)
    auth_mode: str
    # Access-key mode only. Omit/blank to keep the saved key.
    access_key: str | None = Field(default=None, max_length=200)

    @field_validator("endpoint")
    @classmethod
    def valid_endpoint(cls, v: str) -> str:
        return azure_email.normalize_endpoint(v)

    @field_validator("sender")
    @classmethod
    def valid_sender(cls, v: str) -> str:
        v = v.strip()
        if not azure_email.is_valid_sender(v):
            raise ValueError("The sender must be an email address, e.g. DoNotReply@your-domain.com.")
        return v

    @field_validator("auth_mode")
    @classmethod
    def valid_mode(cls, v: str) -> str:
        if v not in azure_email.AUTH_MODES:
            raise ValueError("Choose managed identity or access key.")
        return v

    @field_validator("access_key")
    @classmethod
    def valid_key(cls, v: str | None) -> str | None:
        v = (v or "").strip() or None
        if v is not None:
            try:
                base64.b64decode(v, validate=True)
            except (binascii.Error, ValueError):
                # Never echo the value back.
                raise ValueError("That doesn't look like an Azure access key (copy Key 1 from Azure portal > Keys).") from None
        return v


class AcsTest(AcsWrite):
    to_email: EmailStr


class AcsTestResult(BaseModel):
    ok: bool
    message: str


async def _read(db: AsyncSession) -> AcsRead:
    row = await azure_email.get_admin_row(db)
    admin_config = azure_email.config_from_row(row)
    server = azure_email.server_config()
    active = admin_config or server

    admin = None
    if row is not None:
        updated_by = None
        if row.updated_by_id:
            user = await db.get(User, row.updated_by_id)
            updated_by = user.email if user else None
        admin = AcsAdminRead(
            endpoint=row.endpoint,
            sender=row.sender,
            auth_mode=row.auth_mode,
            has_key=bool(row.encrypted_access_key),
            key_hint=row.key_hint,
            is_enabled=row.is_enabled,
            complete=azure_email.row_config(row) is not None,
            updated_at=row.updated_at,
            updated_by=updated_by,
        )
    return AcsRead(
        source=active.source if active else "none",
        active=AcsActive(endpoint=active.endpoint, sender=active.sender, auth_mode=active.auth_mode) if active else None,
        admin=admin,
        server=AcsServerRead(endpoint=server.endpoint, sender=server.sender) if server else None,
    )


async def _parse(request: Request, model: type[BaseModel]):
    """Validates the JSON body ourselves instead of letting FastAPI do it:
    FastAPI's default 422 echoes the submitted values ("input") back, which
    would put a pasted access key into the response. Errors here carry only
    the message."""
    try:
        data = await request.json()
    except ValueError:
        raise HTTPException(status_code=422, detail="The request body must be JSON.") from None
    if not isinstance(data, dict):
        raise HTTPException(status_code=422, detail="The request body must be a JSON object.")
    try:
        return model.model_validate(data)
    except ValidationError as exc:
        first = exc.errors(include_input=False, include_url=False)[0]
        field = ".".join(str(p) for p in first.get("loc", ()))
        msg = str(first.get("msg", "Invalid value")).removeprefix("Value error, ")
        if first.get("type") == "missing":
            msg = f"{field} is required."
        elif field == "access_key":
            msg = "That doesn't look like an Azure access key (copy Key 1 from Azure portal > Keys)."
        elif field == "to_email":
            msg = "Enter a valid email address to send the test to."
        raise HTTPException(status_code=422, detail=msg) from None


def _saved_key(row: AcsEmailSettings | None) -> str:
    if row is None or not row.encrypted_access_key:
        return ""
    return decrypt_secret(row.encrypted_access_key)


def _config_from_payload(payload: AcsWrite, row: AcsEmailSettings | None, source: str) -> azure_email.AcsConfig:
    if payload.auth_mode == azure_email.ACCESS_KEY:
        key = payload.access_key
        if not key and row is not None and row.encrypted_access_key:
            # Keys belong to one resource: never pair the saved key with a
            # different endpoint (every email would then fail with 401).
            if row.auth_mode != azure_email.ACCESS_KEY or row.endpoint != payload.endpoint:
                raise HTTPException(
                    status_code=422,
                    detail="Paste the access key for this resource (keys are per resource, so the saved one can't be reused).",
                )
            key = _saved_key(row)
        if not key:
            raise HTTPException(status_code=422, detail="Paste the access key (Azure portal > Communication Services > Keys).")
        return azure_email.AcsConfig(payload.endpoint, payload.sender, azure_email.ACCESS_KEY, key, source)
    return azure_email.AcsConfig(payload.endpoint, payload.sender, azure_email.MANAGED_IDENTITY, "", source)


@router.get("", response_model=AcsRead)
async def get_acs_settings(
    _admin: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> AcsRead:
    return await _read(db)


@router.put("", response_model=AcsRead)
async def save_acs_settings(
    request: Request, admin: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> AcsRead:
    """Saves and switches on the admin settings (they then send all email)."""
    payload: AcsWrite = await _parse(request, AcsWrite)
    # One row only (unique `singleton` column): create it if missing without
    # racing a second save, then lock it for this update.
    await db.execute(pg_insert(AcsEmailSettings).values(id=uuid.uuid4(), singleton=True).on_conflict_do_nothing(index_elements=["singleton"]))
    row = await azure_email.get_admin_row(db, for_update=True)
    config = _config_from_payload(payload, row, "admin")
    row.endpoint = config.endpoint
    row.sender = config.sender
    row.auth_mode = config.auth_mode
    if config.auth_mode == azure_email.ACCESS_KEY:
        if payload.access_key:
            row.encrypted_access_key = encrypt_secret(payload.access_key)
            row.key_hint = azure_email.key_hint(payload.access_key)
    else:
        # Managed identity needs no key: don't keep a secret that isn't used.
        row.encrypted_access_key = None
        row.key_hint = None
    row.is_enabled = True
    row.updated_by_id = admin.id
    await db.commit()
    return await _read(db)


@router.post("/test", response_model=AcsTestResult)
async def test_acs_settings(
    request: Request, _admin: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> AcsTestResult:
    """Sends a test email with the values on the form (saved or not) and
    reports Azure's answer. Blank key in access-key mode = the saved key."""
    payload: AcsTest = await _parse(request, AcsTest)
    row = await azure_email.get_admin_row(db)
    config = _config_from_payload(payload, row, "test")
    subject = "WebMagic Informatica — Azure email test"
    body = wrap_email(
        "<p>This is a test email from your WebMagic Informatica admin panel, sent through Azure Communication "
        f"Services ({'access key' if config.auth_mode == azure_email.ACCESS_KEY else 'managed identity'}). "
        "If you received this, these settings work.</p>"
    )
    reply_to = await get_notify_email(db)
    try:
        await asyncio.to_thread(azure_email.send_sync, payload.to_email, subject, body, reply_to, config)
    except Exception as exc:
        message = str(exc)[:500] or type(exc).__name__
        db.add(EmailLog(trigger_key="acs_test", recipient=payload.to_email, subject=subject,
                        status=EmailLogStatus.FAILED, error_message=message))
        await db.commit()
        return AcsTestResult(ok=False, message=message)
    db.add(EmailLog(trigger_key="acs_test", recipient=payload.to_email, subject=subject, status=EmailLogStatus.SENT))
    await db.commit()
    return AcsTestResult(ok=True, message=f"Azure accepted the test email to {payload.to_email}. Check the inbox (and spam).")


@router.post("/disable", response_model=AcsRead)
async def disable_acs_settings(
    admin: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> AcsRead:
    """"Use server settings": the admin row stays saved but switched off, so
    sending goes back to the environment settings (or Gmail/SMTP)."""
    row = await azure_email.get_admin_row(db)
    if row is not None and row.is_enabled:
        row.is_enabled = False
        row.updated_by_id = admin.id
        await db.commit()
    return await _read(db)
