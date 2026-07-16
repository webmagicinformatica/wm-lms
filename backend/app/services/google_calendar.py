import asyncio
import logging
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import requests
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.crypto import decrypt_secret, encrypt_secret
from app.models.google_calendar import (
    GoogleCalendarOAuthState,
    GoogleCalendarSettings,
    GoogleCalendarSyncLog,
    GoogleCalendarSyncStatus,
)
from app.services.error_log import record_error

logger = logging.getLogger("app.google_calendar")

TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
AUTHORIZE_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo"
CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3"
CALENDAR_ID = "primary"
# userinfo.email is only needed once, right after connecting, to show the
# admin which account they linked -- event creation only uses calendar.events.
SCOPES = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.email"
STATE_TTL_MINUTES = 10


async def _get_active_settings(db: AsyncSession) -> GoogleCalendarSettings | None:
    settings = await db.scalar(select(GoogleCalendarSettings).limit(1))
    if settings is None or not settings.encrypted_refresh_token or not settings.is_active:
        return None
    return settings


async def get_calendar_settings(db: AsyncSession) -> GoogleCalendarSettings | None:
    """Public accessor for callers that need the cc_email/title-template
    fields (e.g. to render a calendar event's summary before calling
    create_meet_event) -- same "connected and active" guard as internal
    calendar-writing calls, since these settings are meaningless otherwise."""
    return await _get_active_settings(db)


def _exchange_code_for_tokens(code: str) -> dict:
    app_settings = get_settings()
    resp = requests.post(
        TOKEN_ENDPOINT,
        data={
            "code": code,
            "client_id": app_settings.google_calendar_client_id,
            "client_secret": app_settings.google_calendar_client_secret,
            "redirect_uri": app_settings.google_calendar_redirect_uri,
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
            "client_id": app_settings.google_calendar_client_id,
            "client_secret": app_settings.google_calendar_client_secret,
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


def _extract_meet_link(event: dict) -> str | None:
    for entry in event.get("conferenceData", {}).get("entryPoints", []):
        if entry.get("entryPointType") == "video":
            return entry.get("uri")
    return event.get("hangoutLink")


def _create_event_sync(
    access_token: str,
    summary: str,
    description: str,
    starts_at: datetime,
    ends_at: datetime,
    attendee_emails: list[str],
) -> dict:
    body = {
        "summary": summary,
        "description": description,
        "start": {"dateTime": starts_at.isoformat()},
        "end": {"dateTime": ends_at.isoformat()},
        "attendees": [{"email": email} for email in attendee_emails],
        "conferenceData": {
            "createRequest": {
                "requestId": str(uuid.uuid4()),
                "conferenceSolutionKey": {"type": "hangoutsMeet"},
            }
        },
    }
    resp = requests.post(
        f"{CALENDAR_API_BASE}/calendars/{CALENDAR_ID}/events",
        params={"conferenceDataVersion": 1, "sendUpdates": "all"},
        headers={"Authorization": f"Bearer {access_token}"},
        json=body,
        timeout=10,
    )
    resp.raise_for_status()
    return resp.json()


def _delete_event_sync(access_token: str, event_id: str) -> None:
    resp = requests.delete(
        f"{CALENDAR_API_BASE}/calendars/{CALENDAR_ID}/events/{event_id}",
        params={"sendUpdates": "all"},
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=10,
    )
    # 404/410 means the event is already gone -- not an error for a cleanup call.
    if resp.status_code not in (200, 204, 404, 410):
        resp.raise_for_status()


def _add_attendee_sync(access_token: str, event_id: str, attendee_email: str) -> None:
    """Fetch-then-patch: the Calendar API's PATCH replaces the whole
    `attendees` list rather than appending, so the current list has to be
    read first to avoid dropping existing attendees."""
    resp = requests.get(
        f"{CALENDAR_API_BASE}/calendars/{CALENDAR_ID}/events/{event_id}",
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=10,
    )
    resp.raise_for_status()
    attendees = resp.json().get("attendees", [])
    if any(a.get("email", "").lower() == attendee_email.lower() for a in attendees):
        return
    attendees.append({"email": attendee_email})
    resp = requests.patch(
        f"{CALENDAR_API_BASE}/calendars/{CALENDAR_ID}/events/{event_id}",
        params={"sendUpdates": "all"},
        headers={"Authorization": f"Bearer {access_token}"},
        json={"attendees": attendees},
        timeout=10,
    )
    resp.raise_for_status()


async def create_meet_event(
    db: AsyncSession,
    source: str,
    summary: str,
    description: str,
    starts_at: datetime,
    ends_at: datetime,
    attendee_emails: list[str],
) -> tuple[str, str | None] | None:
    """Awaited (unlike sync_google_contact) because callers need the event
    id + Meet link back to store on the booking, show in the confirmation
    UI, and include in the confirmation email. Never raises -- no Google
    account connected, an expired token, or a broken Calendar API call just
    results in a GoogleCalendarSyncLog(FAILED) row and a None return, so a
    booking always succeeds even when the calendar call fails. attendee_emails
    may be empty (e.g. an Event created before anyone has registered) --
    attendees are then added later via add_calendar_attendee."""
    settings = await _get_active_settings(db)
    if settings is None:
        return None

    attendees_str = ", ".join(attendee_emails)
    try:
        refresh_token = decrypt_secret(settings.encrypted_refresh_token)
        access_token = await asyncio.to_thread(_refresh_access_token_sync, refresh_token)
        event = await asyncio.to_thread(
            _create_event_sync, access_token, summary, description, starts_at, ends_at, attendee_emails
        )
        db.add(
            GoogleCalendarSyncLog(
                source=source, summary=summary, attendees=attendees_str, status=GoogleCalendarSyncStatus.SENT
            )
        )
        await db.commit()
        return event["id"], _extract_meet_link(event)
    except Exception as exc:
        logger.warning("Failed to create Google Calendar event (%s): %s", source, exc)
        db.add(
            GoogleCalendarSyncLog(
                source=source,
                summary=summary,
                attendees=attendees_str,
                status=GoogleCalendarSyncStatus.FAILED,
                error_message=str(exc)[:2000],
            )
        )
        await db.commit()
        await record_error(exc, source="google_calendar", method="create", path=f"{source}: {summary}")
        return None


async def delete_calendar_event(db: AsyncSession, event_id: str) -> None:
    """Best-effort cleanup when a booking is cancelled -- swallows all
    errors (not connected anymore, event already deleted, etc.) since a
    calendar cleanup failure should never block the cancellation itself."""
    settings = await _get_active_settings(db)
    if settings is None:
        return
    try:
        refresh_token = decrypt_secret(settings.encrypted_refresh_token)
        access_token = await asyncio.to_thread(_refresh_access_token_sync, refresh_token)
        await asyncio.to_thread(_delete_event_sync, access_token, event_id)
    except Exception as exc:
        logger.warning("Failed to delete Google Calendar event %s: %s", event_id, exc)
        await record_error(exc, source="google_calendar", method="delete", path=event_id)


async def add_calendar_attendee(db: AsyncSession, event_id: str, attendee_email: str) -> None:
    """Adds a registrant as an attendee to an already-created calendar event
    (e.g. an Event's auto-created invite from create_meet_event). Best-effort
    like delete_calendar_event -- a sync failure should never block the
    registration itself."""
    settings = await _get_active_settings(db)
    if settings is None:
        return
    try:
        refresh_token = decrypt_secret(settings.encrypted_refresh_token)
        access_token = await asyncio.to_thread(_refresh_access_token_sync, refresh_token)
        await asyncio.to_thread(_add_attendee_sync, access_token, event_id, attendee_email)
        db.add(
            GoogleCalendarSyncLog(
                source="event_registration",
                summary=event_id,
                attendees=attendee_email,
                status=GoogleCalendarSyncStatus.SENT,
            )
        )
        await db.commit()
    except Exception as exc:
        logger.warning("Failed to add attendee to Google Calendar event %s: %s", event_id, exc)
        db.add(
            GoogleCalendarSyncLog(
                source="event_registration",
                summary=event_id,
                attendees=attendee_email,
                status=GoogleCalendarSyncStatus.FAILED,
                error_message=str(exc)[:2000],
            )
        )
        await db.commit()
        await record_error(exc, source="google_calendar", method="attendee", path=event_id)


def build_authorize_url(state: str) -> str:
    app_settings = get_settings()
    params = {
        "client_id": app_settings.google_calendar_client_id,
        "redirect_uri": app_settings.google_calendar_redirect_uri,
        "response_type": "code",
        "scope": SCOPES,
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    return f"{AUTHORIZE_ENDPOINT}?{urlencode(params)}"


async def create_oauth_state(db: AsyncSession) -> str:
    state = secrets.token_urlsafe(32)
    db.add(GoogleCalendarOAuthState(state=state))
    await db.commit()
    return state


async def consume_oauth_state(db: AsyncSession, state: str) -> bool:
    """Single-use: validates and deletes the state row regardless of
    outcome, so a replayed callback can never succeed twice."""
    row = await db.scalar(select(GoogleCalendarOAuthState).where(GoogleCalendarOAuthState.state == state))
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

    settings = await db.scalar(select(GoogleCalendarSettings).limit(1))
    if settings is None:
        settings = GoogleCalendarSettings()
        db.add(settings)
    settings.connected_email = connected_email
    settings.encrypted_refresh_token = encrypt_secret(refresh_token)
    settings.is_active = True
    await db.commit()
