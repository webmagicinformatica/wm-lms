"""Sending through Azure Communication Services Email.

Configured with two non-secret environment variables (ACS_EMAIL_ENDPOINT,
ACS_EMAIL_SENDER). There is no key or password: on the Azure VM the backend
authenticates with the VM's managed identity (token from the instance
metadata service), which has the "Communication and Email Service Owner"
role on the Communication Services resource only.
"""

import threading
import time
from dataclasses import dataclass

import requests

from app.config import get_settings

API_VERSION = "2023-03-31"
IMDS_URL = "http://169.254.169.254/metadata/identity/oauth2/token"
RESOURCE = "https://communication.azure.com"
STATUS_POLL_SECONDS = 2
STATUS_POLL_TRIES = 15

@dataclass
class AzureChannel:
    """What the mailer passes around for this channel (never None)."""

    reply_to: str | None


_token: dict = {"value": None, "expires_at": 0.0}
_token_lock = threading.Lock()


def is_configured() -> bool:
    s = get_settings()
    return bool(s.acs_email_endpoint and s.acs_email_sender)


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


def send_sync(to_email: str, subject: str, html_body: str, reply_to: str | None = None) -> None:
    """Hands the email to Azure and waits (briefly) for the outcome, so a
    rejected message raises and is logged as FAILED like the other channels."""
    settings = get_settings()
    token = _get_token()
    body = {
        "senderAddress": settings.acs_email_sender,
        "recipients": {"to": [{"address": to_email}]},
        "content": {"subject": subject, "html": html_body},
    }
    if reply_to:
        body["replyTo"] = [{"address": reply_to}]
    res = requests.post(
        f"{settings.acs_email_endpoint.rstrip('/')}/emails:send",
        params={"api-version": API_VERSION},
        headers={"Authorization": f"Bearer {token}"},
        json=body,
        timeout=20,
    )
    if res.status_code != 202:
        raise RuntimeError(f"Azure email rejected the message ({res.status_code}): {res.text[:300]}")

    operation = res.headers.get("operation-location")
    for _ in range(STATUS_POLL_TRIES if operation else 0):
        status = requests.get(operation, headers={"Authorization": f"Bearer {token}"}, timeout=10).json()
        state = status.get("status")
        if state == "Succeeded":
            return
        if state in ("Failed", "Canceled"):
            raise RuntimeError(f"Azure email {state.lower()}: {status.get('error')}")
        time.sleep(STATUS_POLL_SECONDS)
    # Still running after the wait: Azure accepted it and will deliver.
