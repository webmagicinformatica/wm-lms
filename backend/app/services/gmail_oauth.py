import asyncio
import base64
import secrets
from datetime import datetime, timedelta, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from urllib.parse import urlencode

import requests
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.crypto import decrypt_secret, encrypt_secret
from app.models.gmail_oauth import GmailOAuthSettings, GmailOAuthState

TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
AUTHORIZE_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo"
GMAIL_SEND_ENDPOINT = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
# userinfo.email is only needed once, right after connecting, to show the
# admin which account they linked -- sending only uses gmail.send.
SCOPES = "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email"
STATE_TTL_MINUTES = 10


async def _get_settings_row(db: AsyncSession) -> GmailOAuthSettings | None:
    return await db.scalar(select(GmailOAuthSettings).limit(1))


async def get_connected_settings(db: AsyncSession) -> GmailOAuthSettings | None:
    """Configured (has a refresh token), regardless of the Active toggle --
    used for the admin "send test email" action, which wants to try the
    connection even before flipping triggers on."""
    settings = await _get_settings_row(db)
    if settings is None or not settings.encrypted_refresh_token:
        return None
    return settings


async def get_active_settings(db: AsyncSession) -> GmailOAuthSettings | None:
    """Configured AND active -- the guard used for real trigger emails."""
    settings = await get_connected_settings(db)
    if settings is None or not settings.is_active:
        return None
    return settings


def _exchange_code_for_tokens(code: str) -> dict:
    app_settings = get_settings()
    resp = requests.post(
        TOKEN_ENDPOINT,
        data={
            "code": code,
            "client_id": app_settings.google_gmail_client_id,
            "client_secret": app_settings.google_gmail_client_secret,
            "redirect_uri": app_settings.google_gmail_redirect_uri,
            "grant_type": "authorization_code",
        },
        timeout=10,
    )
    resp.raise_for_status()
    return resp.json()


def _refresh_access_token_sync(refresh_token: str) -> str:
    app_settings = get_settings()
    resp = requests.post(
        TOKEN_ENDPOINT,
        data={
            "refresh_token": refresh_token,
            "client_id": app_settings.google_gmail_client_id,
            "client_secret": app_settings.google_gmail_client_secret,
            "grant_type": "refresh_token",
        },
        timeout=10,
    )
    resp.raise_for_status()
    return resp.json()["access_token"]


def _fetch_connected_email_sync(access_token: str) -> str:
    resp = requests.get(
        USERINFO_ENDPOINT, headers={"Authorization": f"Bearer {access_token}"}, timeout=10
    )
    resp.raise_for_status()
    return resp.json().get("email", "")


def send_sync(settings: GmailOAuthSettings, to_email: str, subject: str, html_body: str) -> None:
    """Sync (called via asyncio.to_thread by app.services.mailer, mirroring
    its _smtp_send) -- refreshes an access token then sends through the
    Gmail API. From is always the connected account: the API rejects a From
    header that doesn't match the authenticated user (or a verified alias),
    so from_name only controls the display name, never the address."""
    message = MIMEMultipart("alternative")
    message["Subject"] = subject
    message["From"] = (
        f"{settings.from_name} <{settings.connected_email}>" if settings.from_name else settings.connected_email
    )
    message["To"] = to_email
    message.attach(MIMEText(html_body, "html"))

    refresh_token = decrypt_secret(settings.encrypted_refresh_token)
    access_token = _refresh_access_token_sync(refresh_token)
    raw = base64.urlsafe_b64encode(message.as_bytes()).decode("utf-8")

    resp = requests.post(
        GMAIL_SEND_ENDPOINT,
        headers={"Authorization": f"Bearer {access_token}"},
        json={"raw": raw},
        timeout=15,
    )
    resp.raise_for_status()


def build_authorize_url(state: str) -> str:
    app_settings = get_settings()
    params = {
        "client_id": app_settings.google_gmail_client_id,
        "redirect_uri": app_settings.google_gmail_redirect_uri,
        "response_type": "code",
        "scope": SCOPES,
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    return f"{AUTHORIZE_ENDPOINT}?{urlencode(params)}"


async def create_oauth_state(db: AsyncSession) -> str:
    state = secrets.token_urlsafe(32)
    db.add(GmailOAuthState(state=state))
    await db.commit()
    return state


async def consume_oauth_state(db: AsyncSession, state: str) -> bool:
    """Single-use: validates and deletes the state row regardless of
    outcome, so a replayed callback can never succeed twice."""
    row = await db.scalar(select(GmailOAuthState).where(GmailOAuthState.state == state))
    if row is None:
        return False
    is_valid = datetime.now(timezone.utc) - row.created_at <= timedelta(minutes=STATE_TTL_MINUTES)
    await db.delete(row)
    await db.commit()
    return is_valid


async def complete_oauth_connection(db: AsyncSession, code: str) -> None:
    tokens = await asyncio.to_thread(_exchange_code_for_tokens, code)
    refresh_token = tokens.get("refresh_token")
    if not refresh_token:
        raise RuntimeError(
            "Google did not return a refresh token. Disconnect and reconnect -- an "
            "account that has already authorized this app once can silently omit it "
            "without prompt=consent, which we always send, so this should be rare."
        )
    access_token = tokens["access_token"]
    connected_email = await asyncio.to_thread(_fetch_connected_email_sync, access_token)

    settings = await _get_settings_row(db)
    if settings is None:
        settings = GmailOAuthSettings()
        db.add(settings)
    settings.connected_email = connected_email
    settings.encrypted_refresh_token = encrypt_secret(refresh_token)
    settings.is_active = True
    await db.commit()
