import asyncio
import logging
import time
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import requests
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.crypto import decrypt_secret, encrypt_secret
from app.database import AsyncSessionLocal
from app.models.google_contacts import (
    GoogleContactLink,
    GoogleContactsOAuthState,
    GoogleContactsSettings,
    GoogleContactSyncLog,
    GoogleContactSyncStatus,
)
from app.services.error_log import record_error

logger = logging.getLogger("app.google_contacts")


def _raise_for_status_logged(resp: requests.Response) -> None:
    if not resp.ok:
        logger.warning("Google API call failed (%s) %s: %s", resp.status_code, resp.url, resp.text)
        # Keep Google's explanation in the error (Admin > Errors shows it).
        raise requests.HTTPError(
            f"{resp.status_code} {resp.reason} for {resp.url.split('?')[0]}: {resp.text[:500]}", response=resp
        )


TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
AUTHORIZE_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo"
PEOPLE_API_BASE = "https://people.googleapis.com/v1"
# userinfo.email is only needed once, right after connecting, to show the
# admin which account they linked -- the actual contact writes only use
# the contacts scope.
SCOPES = "https://www.googleapis.com/auth/contacts https://www.googleapis.com/auth/userinfo.email"
STATE_TTL_MINUTES = 10

# Human-readable label for each sync_google_contact() `source` key, written
# into the contact's Notes field at creation time (see _create_contact_sync)
# so anyone looking at the contact in Google Contacts can see how it first
# got there. Falls back to the raw source key if a new one is added here
# without a label.
SOURCE_LABELS = {
    "signup": "Signup",
    "phone_gate": "Phone number added (phone gate)",
    "event_registration": "Event registration",
    "lead_capture": "Lead form / brochure download",
    "contact_form": "Contact form",
    "advisor_enquiry": "Talk to Advisor booking",
    "profile_update": "Name changed (My Profile)",
}

# Fire-and-forget sends are scheduled via asyncio.create_task -- keep a
# reference to each task so it isn't garbage-collected mid-flight, mirroring
# app.services.mailer._fire_and_forget.
_background_tasks: set[asyncio.Task] = set()


def _fire_and_forget(coro) -> None:
    task = asyncio.create_task(coro)
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)


async def _get_active_settings(db: AsyncSession) -> GoogleContactsSettings | None:
    settings = await db.scalar(select(GoogleContactsSettings).limit(1))
    if settings is None or not settings.encrypted_refresh_token or not settings.is_active:
        return None
    return settings


def _exchange_code_for_tokens(code: str) -> dict:
    app_settings = get_settings()
    resp = requests.post(
        TOKEN_ENDPOINT,
        data={
            "code": code,
            "client_id": app_settings.google_contacts_client_id,
            "client_secret": app_settings.google_contacts_client_secret,
            "redirect_uri": app_settings.google_contacts_redirect_uri,
            "grant_type": "authorization_code",
        },
        timeout=10,
    )
    _raise_for_status_logged(resp)
    return resp.json()


def _refresh_access_token_sync(refresh_token: str) -> str:
    app_settings = get_settings()
    resp = requests.post(
        TOKEN_ENDPOINT,
        data={
            "refresh_token": refresh_token,
            "client_id": app_settings.google_contacts_client_id,
            "client_secret": app_settings.google_contacts_client_secret,
            "grant_type": "refresh_token",
        },
        timeout=10,
    )
    _raise_for_status_logged(resp)
    return resp.json()["access_token"]


def _fetch_connected_email_sync(access_token: str) -> str:
    resp = requests.get(
        USERINFO_ENDPOINT, headers={"Authorization": f"Bearer {access_token}"}, timeout=10
    )
    _raise_for_status_logged(resp)
    return resp.json().get("email", "")


def _create_contact_sync(access_token: str, name: str, email: str | None, phone: str | None, source: str) -> str:
    body: dict = {}
    if name:
        body["names"] = [{"givenName": name}]
    if email:
        body["emailAddresses"] = [{"value": email}]
    if phone:
        body["phoneNumbers"] = [{"value": phone}]
    # Only set at creation, never touched by _update_contact_sync -- a
    # permanent record of how this contact first entered the system, not
    # overwritten by whatever source happens to sync it next.
    label = SOURCE_LABELS.get(source, source)
    body["biographies"] = [{"value": f"Created via: {label}", "contentType": "TEXT_PLAIN"}]

    resp = requests.post(
        f"{PEOPLE_API_BASE}/people:createContact",
        headers={"Authorization": f"Bearer {access_token}"},
        json=body,
        timeout=10,
    )
    _raise_for_status_logged(resp)
    return resp.json()["resourceName"]


def _update_contact_sync(
    access_token: str, resource_name: str, name: str, email: str | None, phone: str | None
) -> None:
    # Several sign-ups by the same person in quick succession (e.g. "Notify
    # me" on a few courses) update one contact concurrently; Google rejects
    # all but the first with a 400 because the etag moved on. Re-read the
    # etag and try again.
    for attempt in range(3):
        try:
            _update_contact_once(access_token, resource_name, name, email, phone)
            return
        except requests.HTTPError as exc:
            if exc.response is None or exc.response.status_code != 400 or attempt == 2:
                raise
            time.sleep(1 + attempt)


def _update_contact_once(
    access_token: str, resource_name: str, name: str, email: str | None, phone: str | None
) -> None:
    # updatePersonFields scopes which field groups get replaced -- fields
    # left out of it are untouched, so we only ever send the groups we have
    # fresh data for. This avoids clobbering fields an admin added by hand
    # in Google Contacts (e.g. an address), and avoids blanking out an
    # existing email when only a phone number just arrived, or vice versa.
    get_resp = requests.get(
        f"{PEOPLE_API_BASE}/{resource_name}",
        params={"personFields": "names,emailAddresses,phoneNumbers"},
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=10,
    )
    _raise_for_status_logged(get_resp)
    etag = get_resp.json()["etag"]

    body: dict = {"etag": etag}
    update_fields = []
    if name:
        body["names"] = [{"givenName": name}]
        update_fields.append("names")
    if email:
        body["emailAddresses"] = [{"value": email}]
        update_fields.append("emailAddresses")
    if phone:
        body["phoneNumbers"] = [{"value": phone}]
        update_fields.append("phoneNumbers")
    if not update_fields:
        return

    resp = requests.patch(
        f"{PEOPLE_API_BASE}/{resource_name}:updateContact",
        params={"updatePersonFields": ",".join(update_fields)},
        headers={"Authorization": f"Bearer {access_token}"},
        json=body,
        timeout=10,
    )
    _raise_for_status_logged(resp)


def _upsert_contact_sync(
    access_token: str,
    name: str,
    email: str | None,
    phone: str | None,
    existing_resource_name: str | None,
    source: str,
) -> str:
    if existing_resource_name:
        _update_contact_sync(access_token, existing_resource_name, name, email, phone)
        return existing_resource_name
    return _create_contact_sync(access_token, name, email, phone, source)


async def _find_link(
    db: AsyncSession, email: str | None, phone: str | None
) -> GoogleContactLink | None:
    if email:
        link = await db.scalar(select(GoogleContactLink).where(GoogleContactLink.email == email))
        if link is not None:
            return link
    if phone:
        link = await db.scalar(select(GoogleContactLink).where(GoogleContactLink.phone == phone))
        if link is not None:
            return link
    return None


async def _sync_contact(source: str, name: str, email: str | None, phone: str | None) -> None:
    async with AsyncSessionLocal() as db:
        settings = await _get_active_settings(db)
        if settings is None:
            return

        try:
            refresh_token = decrypt_secret(settings.encrypted_refresh_token)
            access_token = await asyncio.to_thread(_refresh_access_token_sync, refresh_token)

            link = await _find_link(db, email, phone)
            resource_name = await asyncio.to_thread(
                _upsert_contact_sync,
                access_token,
                name,
                email,
                phone,
                link.resource_name if link else None,
                source,
            )

            if link is None:
                db.add(GoogleContactLink(email=email, phone=phone, resource_name=resource_name))
            else:
                link.email = email or link.email
                link.phone = phone or link.phone

            db.add(
                GoogleContactSyncLog(
                    source=source,
                    name=name,
                    email=email,
                    phone=phone,
                    status=GoogleContactSyncStatus.SENT,
                )
            )
        except Exception as exc:
            logger.warning(
                "Failed to sync Google contact (%s) for %s: %s", source, email or phone, exc
            )
            db.add(
                GoogleContactSyncLog(
                    source=source,
                    name=name,
                    email=email,
                    phone=phone,
                    status=GoogleContactSyncStatus.FAILED,
                    error_message=str(exc)[:2000],
                )
            )
            await record_error(exc, source="google_contacts", method="sync", path=f"{source}: {email or phone or ''}")
        await db.commit()


def sync_google_contact(source: str, name: str, email: str | None, phone: str | None) -> None:
    """Fire-and-forget: schedules the sync on a fresh DB session so it never
    blocks or fails the caller's request. Never raises -- no Google account
    connected, or a broken People API call, just results in a
    GoogleContactSyncLog(FAILED) row or a silent no-op, not a 500 for the
    underlying form submission. Mirrors app.services.mailer.trigger_email."""
    if not email and not phone:
        return
    _fire_and_forget(_sync_contact(source, name, email, phone))


def build_authorize_url(state: str) -> str:
    app_settings = get_settings()
    params = {
        "client_id": app_settings.google_contacts_client_id,
        "redirect_uri": app_settings.google_contacts_redirect_uri,
        "response_type": "code",
        "scope": SCOPES,
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    return f"{AUTHORIZE_ENDPOINT}?{urlencode(params)}"


async def create_oauth_state(db: AsyncSession) -> str:
    state = secrets.token_urlsafe(32)
    db.add(GoogleContactsOAuthState(state=state))
    await db.commit()
    return state


async def consume_oauth_state(db: AsyncSession, state: str) -> bool:
    """Single-use: validates and deletes the state row regardless of
    outcome, so a replayed callback can never succeed twice."""
    row = await db.scalar(
        select(GoogleContactsOAuthState).where(GoogleContactsOAuthState.state == state)
    )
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

    settings = await db.scalar(select(GoogleContactsSettings).limit(1))
    if settings is None:
        settings = GoogleContactsSettings()
        db.add(settings)
    settings.connected_email = connected_email
    settings.encrypted_refresh_token = encrypt_secret(refresh_token)
    settings.is_active = True
    await db.commit()
