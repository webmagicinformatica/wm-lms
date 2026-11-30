"""Two-step sign-in endpoints (P6-07). The flow and the security model are
described in app/services/two_factor.py."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.routes.auth import _issue_token_pair
from app.core import totp
from app.core.crypto import decrypt_secret, encrypt_secret
from app.core.deps import get_current_user, require_role
from app.core.rate_limit import limit_identifier, rate_limit
from app.core.security import decode_token, password_marker
from app.database import get_db
from app.models.user import Role, User
from app.models.user_device import UserDevice
from app.schemas.user import (
    MfaVerifyRequest,
    TokenPair,
    TwoFactorCodeRequest,
    TwoFactorSetupStart,
)
from app.services.two_factor import is_enabled, note_signin, supports_two_factor

router = APIRouter(tags=["two-factor"])

INVALID_CODE = "That code didn't work. Check the time on your phone and try again, or use a backup code."


class TwoFactorStatus(BaseModel):
    available: bool
    enabled: bool
    enabled_at: datetime | None
    backup_codes_left: int
    # Admins can't switch it off themselves (another admin can reset it).
    can_disable: bool


class TwoFactorSetup(BaseModel):
    secret: str
    otpauth_uri: str
    qr_size: int
    qr_path: str


class TwoFactorEnabled(BaseModel):
    backup_codes: list[str]
    tokens: TokenPair


class BackupCodes(BaseModel):
    backup_codes: list[str]


def _status(user: User) -> TwoFactorStatus:
    return TwoFactorStatus(
        available=supports_two_factor(user),
        enabled=is_enabled(user),
        enabled_at=user.totp_enabled_at,
        backup_codes_left=len(user.totp_backup_codes or []) if is_enabled(user) else 0,
        can_disable=is_enabled(user) and user.role != Role.ADMIN,
    )


def _limit_attempts(request: Request, user_id: UUID) -> None:
    """Code guesses: 6 per 5 minutes and 20 per hour per account, on top of
    the per-IP limit on each route. 10^6 codes x 3 valid at a time makes
    guessing hopeless at that rate."""
    limit_identifier("mfa-5m", str(user_id), 6, 300)
    limit_identifier("mfa-1h", str(user_id), 20, 3600)


def check_code(user: User, code: str, *, allow_backup: bool = True) -> bool:
    """Accepts a current authenticator code (never the same step twice) or,
    when allowed, an unused backup code (which is then used up). Mutates the
    user row; the caller commits."""
    secret = decrypt_secret(user.totp_secret) if user.totp_secret else ""
    if totp.looks_like_totp(code):
        step = totp.verify_code(secret, code, user.totp_last_step)
        if step is None:
            return False
        user.totp_last_step = step
        return True
    if not allow_backup:
        return False
    hashed = totp.hash_backup_code(code)
    remaining = list(user.totp_backup_codes or [])
    if hashed not in remaining:
        return False
    remaining.remove(hashed)
    user.totp_backup_codes = remaining
    return True


@router.post(
    "/api/auth/2fa/verify",
    response_model=TokenPair,
    dependencies=[Depends(rate_limit("mfa-verify", 30, 300))],
)
async def verify_second_step(
    payload: MfaVerifyRequest, request: Request, db: AsyncSession = Depends(get_db)
) -> TokenPair:
    """Second sign-in step: the challenge from login / Google / reset plus a
    code gives the real token pair (with the mfa claim)."""
    claims = decode_token(payload.mfa_token)
    if claims is None or claims.get("type") != "mfa_challenge":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Your sign-in timed out. Please sign in again.")
    try:
        user_id = UUID(str(claims.get("sub")))
    except ValueError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Your sign-in timed out. Please sign in again.")
    _limit_attempts(request, user_id)

    # Row lock: two requests can't both spend the same backup code or step.
    user = await db.get(User, user_id, with_for_update=True)
    if user is None or not is_enabled(user) or claims.get("pwd") != password_marker(user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Your sign-in timed out. Please sign in again.")
    if not check_code(user, payload.code):
        await db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, INVALID_CODE)
    await db.commit()
    await db.refresh(user)

    device_token = await note_signin(db, user, request)
    return _issue_token_pair(user, mfa=True, device_token=device_token)


@router.get("/api/auth/2fa", response_model=TwoFactorStatus)
async def get_status(user: User = Depends(get_current_user)) -> TwoFactorStatus:
    return _status(user)


@router.post(
    "/api/auth/2fa/setup",
    response_model=TwoFactorSetup,
    dependencies=[Depends(rate_limit("mfa-setup", 20, 3600))],
)
async def start_setup(
    payload: TwoFactorSetupStart,
    request: Request,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> TwoFactorSetup:
    """Creates a new secret (kept as pending until a code from it is
    confirmed). Replacing an existing authenticator needs a current code."""
    if is_enabled(user):
        _limit_attempts(request, user.id)
        if not payload.code or not check_code(user, payload.code):
            await db.rollback()
            raise HTTPException(status.HTTP_400_BAD_REQUEST, INVALID_CODE)
    secret = totp.new_secret()
    user.totp_pending_secret = encrypt_secret(secret)
    await db.commit()
    uri = totp.provisioning_uri(secret, user.email)
    size, path = totp.qr_svg_path(uri)
    return TwoFactorSetup(secret=secret, otpauth_uri=uri, qr_size=size, qr_path=path)


@router.post("/api/auth/2fa/enable", response_model=TwoFactorEnabled)
async def confirm_setup(
    payload: TwoFactorCodeRequest,
    request: Request,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> TwoFactorEnabled:
    """A code from the pending secret switches two-step sign-in on (or moves
    it to the new authenticator). Returns 10 backup codes, shown once, and a
    fresh token pair with the mfa claim for this browser. Every other
    session without that claim stops working."""
    _limit_attempts(request, user.id)
    pending = decrypt_secret(user.totp_pending_secret) if user.totp_pending_secret else ""
    if not pending:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Start the setup again to get a new QR code.")
    step = totp.verify_code(pending, payload.code, None)
    if step is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That code didn't match. Enter the 6-digit code your app shows now.")

    codes = totp.new_backup_codes()
    user.totp_secret = user.totp_pending_secret
    user.totp_pending_secret = None
    user.totp_last_step = step
    user.totp_backup_codes = [totp.hash_backup_code(c) for c in codes]
    user.totp_enabled_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)
    return TwoFactorEnabled(backup_codes=codes, tokens=_issue_token_pair(user, mfa=True))


@router.post("/api/auth/2fa/backup-codes", response_model=BackupCodes)
async def regenerate_backup_codes(
    payload: TwoFactorCodeRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BackupCodes:
    """New set of 10 backup codes (the old ones stop working). Needs a
    current authenticator code."""
    if not is_enabled(user):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Two-step sign-in is not on.")
    _limit_attempts(request, user.id)
    if not check_code(user, payload.code, allow_backup=False):
        await db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Enter the 6-digit code from your authenticator app.")
    codes = totp.new_backup_codes()
    user.totp_backup_codes = [totp.hash_backup_code(c) for c in codes]
    await db.commit()
    return BackupCodes(backup_codes=codes)


@router.post("/api/auth/2fa/disable", response_model=TokenPair)
async def disable(
    payload: TwoFactorCodeRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TokenPair:
    """Instructors may switch it off with a code. Admins can't (it is
    enforced for them once set up); another admin can reset it."""
    if not is_enabled(user):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Two-step sign-in is not on.")
    if user.role == Role.ADMIN:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Admins keep two-step sign-in on. To move to a new phone, replace your authenticator instead.",
        )
    _limit_attempts(request, user.id)
    if not check_code(user, payload.code):
        await db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, INVALID_CODE)
    clear_two_factor(user)
    await db.commit()
    await db.refresh(user)
    return _issue_token_pair(user)


class DeviceRead(BaseModel):
    label: str
    first_seen_at: datetime
    last_seen_at: datetime


@router.get("/api/auth/devices", response_model=list[DeviceRead])
async def list_devices(
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[DeviceRead]:
    """Browsers this account signed in from (newest first), for Security."""
    rows = await db.scalars(
        select(UserDevice).where(UserDevice.user_id == user.id).order_by(UserDevice.last_seen_at.desc()).limit(20)
    )
    return [DeviceRead(label=r.label, first_seen_at=r.first_seen_at, last_seen_at=r.last_seen_at) for r in rows]


def clear_two_factor(user: User) -> None:
    user.totp_secret = None
    user.totp_pending_secret = None
    user.totp_enabled_at = None
    user.totp_last_step = None
    user.totp_backup_codes = None
