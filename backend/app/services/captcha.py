"""Cloudflare Turnstile check for public forms (CF-01).

`verify_turnstile` asks Cloudflare whether the token the browser widget gave us
is real. With no secret configured the CAPTCHA is off and every request passes.
If Cloudflare itself can't be reached we let the message through (and log it):
losing a real enquiry is worse than one spam message on a rare outage.
"""

import asyncio
import logging

import requests

from app.config import get_settings

log = logging.getLogger(__name__)

SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


def captcha_enabled() -> bool:
    return bool(get_settings().turnstile_secret_key)


def _siteverify(secret: str, token: str, remote_ip: str | None) -> bool | None:
    data = {"secret": secret, "response": token}
    if remote_ip:
        data["remoteip"] = remote_ip
    try:
        resp = requests.post(SITEVERIFY_URL, data=data, timeout=8)
        body = resp.json()
    except (requests.RequestException, ValueError) as exc:
        log.warning("Turnstile siteverify unreachable: %s", exc)
        return None
    if not body.get("success"):
        log.info("Turnstile rejected a token: %s", body.get("error-codes"))
    return bool(body.get("success"))


async def verify_turnstile(token: str | None, remote_ip: str | None = None) -> bool:
    secret = get_settings().turnstile_secret_key
    if not secret:
        return True
    if not token:
        return False
    result = await asyncio.to_thread(_siteverify, secret, token, remote_ip)
    return True if result is None else result
