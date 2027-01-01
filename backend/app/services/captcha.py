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
SITE_DOMAIN = "webmagicinformatica.com"


def captcha_enabled() -> bool:
    return bool(get_settings().turnstile_secret_key)


def _siteverify(secret: str, token: str, remote_ip: str | None, action: str | None = None) -> bool | None:
    data = {"secret": secret, "response": token}
    if remote_ip:
        data["remoteip"] = remote_ip
    try:
        resp = requests.post(SITEVERIFY_URL, data=data, timeout=8)
        body = resp.json()
    except (requests.RequestException, ValueError) as exc:
        # Loud on purpose: while this lasts the CAPTCHA is effectively off.
        log.error("Turnstile siteverify unreachable, letting the message through: %s", exc)
        return None
    if not body.get("success"):
        log.info("Turnstile rejected a token: %s", body.get("error-codes"))
        return False
    # A real token also says where it was made: our site, and the same form.
    # Cloudflare's test keys report example.com and no action, so they skip this.
    if not (body.get("metadata") or {}).get("result_with_testing_key"):
        host = (body.get("hostname") or "").lower()
        if host != SITE_DOMAIN and not host.endswith("." + SITE_DOMAIN):
            log.info("Turnstile token from another host: %s", host)
            return False
        if action and body.get("action") != action:
            log.info("Turnstile token for another form: %s", body.get("action"))
            return False
    return True


async def verify_turnstile(token: str | None, remote_ip: str | None = None, action: str | None = None) -> bool:
    secret = get_settings().turnstile_secret_key
    if not secret:
        return True
    if not token:
        return False
    result = await asyncio.to_thread(_siteverify, secret, token, remote_ip, action)
    return True if result is None else result
