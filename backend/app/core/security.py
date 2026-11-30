import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

import bcrypt
from jose import JWTError, jwt

from app.config import get_settings

settings = get_settings()

TokenType = Literal["access", "refresh"]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def generate_reset_token() -> tuple[str, str]:
    """Returns (raw_token, token_hash). Only the raw token is emailed to the
    user; only its SHA-256 hash is stored, so a DB read alone can't be used
    to reset an account's password."""
    raw_token = secrets.token_urlsafe(32)
    return raw_token, hash_reset_token(raw_token)


def hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_token(
    user_id: UUID,
    role: str,
    token_type: TokenType,
    has_phone: bool = False,
    mfa: bool = False,
    mfa_at: int | None = None,
) -> str:
    now = datetime.now(timezone.utc)
    if token_type == "access":
        expires_delta = timedelta(minutes=settings.access_token_expire_minutes)
    else:
        expires_delta = timedelta(days=settings.refresh_token_expire_days)

    payload = {
        "sub": str(user_id),
        "role": role,
        "type": token_type,
        # Lets the frontend's proxy gate STUDENT browsing on phone_number
        # being on file without a network round-trip per request. Reissued
        # by PATCH /api/auth/me/phone the moment the number is added.
        "has_phone": has_phone,
        # True only on tokens minted after the second sign-in step (P6-07).
        # Accounts with two-step sign-in on reject tokens without it
        # (core/deps.py, the refresh route), so a token issued before the
        # second step, or before 2FA was switched on, grants nothing.
        "mfa": mfa,
        "iat": now,
        "exp": now + expires_delta,
    }
    if mfa:
        # When the second step was passed (unix seconds). Carried unchanged
        # through refreshes, so a session can be checked against the
        # account's current authenticator: it only counts while
        # mfa_at >= users.totp_enabled_at (core/deps.token_satisfies_mfa).
        payload["mfa_at"] = mfa_at if mfa_at is not None else int(now.timestamp())
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    except JWTError:
        return None


MFA_CHALLENGE_MINUTES = 5


def create_mfa_challenge_token(user_id: UUID, password_marker: str) -> str:
    """Short-lived proof that the first sign-in step (password, Google or a
    reset link) passed. Its type is "mfa_challenge", so get_current_user and
    the frontend's verifyAccessToken never accept it as a session; only
    POST /api/auth/2fa/verify does, together with a valid code."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "type": "mfa_challenge",
        # Changes when the password changes, so a challenge can't outlive it.
        "pwd": password_marker,
        "jti": secrets.token_urlsafe(8),
        "iat": now,
        "exp": now + timedelta(minutes=MFA_CHALLENGE_MINUTES),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def password_marker(password_hash: str | None) -> str:
    return hashlib.sha256((password_hash or "-").encode("utf-8")).hexdigest()[:16]
