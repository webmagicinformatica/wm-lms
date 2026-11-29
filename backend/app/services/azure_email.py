"""Sending through Azure Communication Services Email.

Where the settings come from (resolve_config), first match wins:

1. The admin row (Admin > Email sending, table acs_email_settings) when it is
   switched on and complete.
2. The server environment: ACS_EMAIL_ENDPOINT and ACS_EMAIL_SENDER (both
   non-secret). This is the original setup and keeps working untouched.
3. Neither: the mailer falls back to Gmail, then SMTP.

Two ways to sign in to Azure:

- "managed_identity" (recommended, no key): on the Azure VM the backend gets a
  token from the instance metadata service for the VM's managed identity,
  which has the "Communication and Email Service Owner" role on the
  Communication Services resource only. Environment settings always use this.
- "access_key": the resource's access key (Azure portal > Communication
  Services > Keys), stored encrypted in the admin row. Each request is signed
  with ACS's HMAC-SHA256 scheme (sign_request). The key is never logged and
  never put in an error message.
"""

import base64
import hashlib
import hmac
import json
import re
import threading
import time
from dataclasses import dataclass, field
from email.utils import formatdate
from urllib.parse import urlsplit

import requests
from sqlalchemy import select

from app.config import get_settings
from app.core.crypto import decrypt_secret

API_VERSION = "2023-03-31"
IMDS_URL = "http://169.254.169.254/metadata/identity/oauth2/token"
RESOURCE = "https://communication.azure.com"
STATUS_POLL_SECONDS = 2
STATUS_POLL_TRIES = 15

MANAGED_IDENTITY = "managed_identity"
ACCESS_KEY = "access_key"
AUTH_MODES = (MANAGED_IDENTITY, ACCESS_KEY)

_ENDPOINT_HOST = re.compile(r"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9-]+)*\.communication\.azure\.com$")
_EMAIL = re.compile(r"^[^@\s<>\"']+@[^@\s<>\"']+\.[^@\s<>\"']+$")


@dataclass(frozen=True)
class AcsConfig:
    """Everything one send needs. `access_key` is excluded from repr so the
    config can never leak the key through a log line or traceback."""

    endpoint: str
    sender: str
    auth_mode: str = MANAGED_IDENTITY
    access_key: str = field(default="", repr=False)
    source: str = "server"  # "admin" | "server" | "test"


@dataclass
class AzureChannel:
    """What the mailer passes around for this channel (never None)."""

    config: AcsConfig
    reply_to: str | None


_token: dict = {"value": None, "expires_at": 0.0}
_token_lock = threading.Lock()


# --- Validation (shared by the admin API) ---------------------------------


def normalize_endpoint(value: str) -> str:
    """Returns "https://<resource>.<region>.communication.azure.com" or raises
    ValueError. Only https, no credentials, port, path, query or fragment, so
    signed requests and tokens can only ever go to an Azure ACS host."""
    raw = (value or "").strip()
    parts = urlsplit(raw)
    host = (parts.hostname or "").lower()
    if (
        parts.scheme != "https"
        or not host
        or parts.username
        or parts.password
        or parts.port
        or parts.path not in ("", "/")
        or parts.query
        or parts.fragment
        or not _ENDPOINT_HOST.match(host)
    ):
        raise ValueError(
            "The endpoint must look like https://your-resource.<region>.communication.azure.com "
            "(Azure portal > Communication Services > Keys)."
        )
    return f"https://{host}"


def is_valid_sender(value: str) -> bool:
    return bool(_EMAIL.match((value or "").strip())) and len(value.strip()) <= 255


def key_hint(access_key: str) -> str:
    # Azure keys end in "=" padding; show real characters.
    return access_key.rstrip("=")[-4:] if access_key else ""


# --- Where the settings come from -----------------------------------------


def server_config() -> AcsConfig | None:
    s = get_settings()
    if s.acs_email_endpoint and s.acs_email_sender:
        return AcsConfig(endpoint=s.acs_email_endpoint, sender=s.acs_email_sender, auth_mode=MANAGED_IDENTITY, source="server")
    return None


def is_configured() -> bool:
    """True when the server environment configures ACS (kept for callers that
    only care about the environment; the mailer uses resolve_config)."""
    return server_config() is not None


def config_from_row(row) -> AcsConfig | None:
    """The admin row as a config, or None when it is off or incomplete (an
    access-key row whose key is missing or can no longer be decrypted counts
    as incomplete, so sending falls back instead of failing every email)."""
    if row is None or not row.is_enabled:
        return None
    return row_config(row)


def row_config(row) -> AcsConfig | None:
    """The saved admin values as a config whether or not they are switched
    on; None when incomplete."""
    if row is None or not row.endpoint or not row.sender:
        return None
    if row.auth_mode == ACCESS_KEY:
        key = decrypt_secret(row.encrypted_access_key) if row.encrypted_access_key else ""
        if not key:
            return None
        return AcsConfig(endpoint=row.endpoint, sender=row.sender, auth_mode=ACCESS_KEY, access_key=key, source="admin")
    if row.auth_mode == MANAGED_IDENTITY:
        return AcsConfig(endpoint=row.endpoint, sender=row.sender, auth_mode=MANAGED_IDENTITY, source="admin")
    return None


async def get_admin_row(db, for_update: bool = False):
    """The single admin row (enforced by the unique `singleton` column)."""
    from app.models.email import AcsEmailSettings

    stmt = select(AcsEmailSettings).where(AcsEmailSettings.singleton.is_(True))
    if for_update:
        stmt = stmt.with_for_update()
    return await db.scalar(stmt)


async def resolve_config(db) -> AcsConfig | None:
    """Admin row (on and complete) -> environment -> None."""
    return config_from_row(await get_admin_row(db)) or server_config()


# --- Signing in -------------------------------------------------------------


def _get_token() -> str:
    with _token_lock:
        if _token["value"] and _token["expires_at"] - time.time() > 300:
            return _token["value"]
        r = requests.get(
            IMDS_URL,
            params={"api-version": "2018-02-01", "resource": RESOURCE},
            headers={"Metadata": "true"},
            timeout=10,
        )
        r.raise_for_status()
        data = r.json()
        _token["value"] = data["access_token"]
        _token["expires_at"] = float(data.get("expires_on") or time.time() + 3000)
        return _token["value"]


def sign_request(method: str, url: str, body: bytes, access_key: str, date: str | None = None) -> dict[str, str]:
    """ACS HMAC-SHA256 request signing (Azure docs: "Sign an HTTP request").

    string-to-sign = VERB + "\\n" + path_and_query + "\\n" + "<x-ms-date>;<host>;<x-ms-content-sha256>"
    signature      = base64(HMAC-SHA256(base64decode(access_key), string-to-sign))

    Returns the headers to add: x-ms-date, x-ms-content-sha256, Authorization
    (host is sent by requests from the URL and matches the signed value)."""
    parts = urlsplit(url)
    path_and_query = (parts.path or "/") + (f"?{parts.query}" if parts.query else "")
    host = parts.netloc
    date = date or formatdate(usegmt=True)
    content_hash = base64.b64encode(hashlib.sha256(body).digest()).decode()
    string_to_sign = f"{method.upper()}\n{path_and_query}\n{date};{host};{content_hash}"
    try:
        secret = base64.b64decode(access_key, validate=True)
    except Exception:
        raise RuntimeError("The access key isn't valid (it should be the base64 key from Azure portal > Keys).") from None
    signature = base64.b64encode(hmac.new(secret, string_to_sign.encode("utf-8"), hashlib.sha256).digest()).decode()
    return {
        "x-ms-date": date,
        "x-ms-content-sha256": content_hash,
        "Authorization": f"HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature={signature}",
    }


def _scrub(message: str, config: AcsConfig) -> str:
    if config.access_key and config.access_key in message:
        message = message.replace(config.access_key, "[access key]")
    return message


# --- Sending ----------------------------------------------------------------


def send_sync(
    to_email: str,
    subject: str,
    html_body: str,
    reply_to: str | None = None,
    config: AcsConfig | None = None,
) -> None:
    """Hands the email to Azure and waits (briefly) for the outcome, so a
    rejected message raises and is logged as FAILED like the other channels.
    Without `config`, uses the server environment (the original behaviour)."""
    config = config or server_config()
    if config is None:
        raise RuntimeError("Azure Communication Services isn't configured.")
    try:
        _send(config, to_email, subject, html_body, reply_to)
    except RuntimeError as exc:
        raise RuntimeError(_scrub(str(exc), config)) from None
    except requests.RequestException as exc:
        # Connection errors carry the URL only, never the key; scrub anyway.
        raise RuntimeError(_scrub(f"Couldn't reach Azure: {type(exc).__name__}: {exc}", config)[:500]) from None


def _send(config: AcsConfig, to_email: str, subject: str, html_body: str, reply_to: str | None) -> None:
    body = {
        "senderAddress": config.sender,
        "recipients": {"to": [{"address": to_email}]},
        "content": {"subject": subject, "html": html_body},
    }
    if reply_to:
        body["replyTo"] = [{"address": reply_to}]
    url = f"{config.endpoint.rstrip('/')}/emails:send"

    if config.auth_mode == ACCESS_KEY:
        # Signed requests must send exactly the bytes that were hashed.
        payload = json.dumps(body).encode("utf-8")
        full_url = f"{url}?api-version={API_VERSION}"
        headers = {"Content-Type": "application/json", **sign_request("POST", full_url, payload, config.access_key)}
        res = requests.post(full_url, headers=headers, data=payload, timeout=20)
    else:
        try:
            token = _get_token()
        except requests.RequestException:
            raise RuntimeError(
                "Couldn't get a managed identity token. Managed identity only works on the Azure VM "
                "with an identity that has access to this Communication Services resource."
            ) from None
        res = requests.post(
            url,
            params={"api-version": API_VERSION},
            headers={"Authorization": f"Bearer {token}"},
            json=body,
            timeout=20,
        )
    if res.status_code != 202:
        raise RuntimeError(f"Azure email rejected the message ({res.status_code}): {res.text[:300]}")

    operation = res.headers.get("operation-location")
    # Only poll our own ACS host: the status call carries our credentials.
    if operation and urlsplit(operation).netloc.lower() != urlsplit(config.endpoint).netloc.lower():
        operation = None
    for _ in range(STATUS_POLL_TRIES if operation else 0):
        if config.auth_mode == ACCESS_KEY:
            headers = sign_request("GET", operation, b"", config.access_key)
        else:
            headers = {"Authorization": f"Bearer {token}"}
        r = requests.get(operation, headers=headers, timeout=10)
        if r.status_code in (401, 403):
            raise RuntimeError(f"Azure refused the status check ({r.status_code})")
        if r.status_code != 200:
            return  # Azure already accepted it (202); don't fail on the status check.
        try:
            status = r.json()
        except ValueError:
            return  # Same: accepted, status unreadable.
        state = status.get("status") if isinstance(status, dict) else None
        if state == "Succeeded":
            return
        if state in ("Failed", "Canceled"):
            raise RuntimeError(f"Azure email {state.lower()}: {status.get('error')}")
        time.sleep(STATUS_POLL_SECONDS)
    # Still running after the wait: Azure accepted it and will deliver.
