"""Two-step sign-in and new-device alerts for admins and instructors (P6-07).

Sign-in flow (routes/auth.py, routes/two_factor.py):

1. First step: password (POST /api/auth/login), Google (POST /api/auth/google)
   or a password-reset link (POST /api/auth/reset-password).
2. If the account has two-step sign-in on (`users.totp_enabled_at`), that
   step returns `{"mfa_required": true, "mfa_token": ...}` instead of tokens.
   The mfa_token (type "mfa_challenge", 5 minutes) is not a session.
3. POST /api/auth/2fa/verify with the mfa_token and a 6-digit code or a
   backup code returns the real token pair, carrying the "mfa" claim. Code
   attempts are rate limited per account and per IP.

Tokens without the "mfa" claim are refused for accounts with 2FA on
(core/deps.token_satisfies_mfa, and the refresh route), which closes the
"token issued before the second step / before 2FA was switched on" gaps.

New device alerts: on every completed admin/instructor sign-in the browser's
signed `wm_device` cookie (random id + HMAC) is checked against
`user_devices`; an unknown device is recorded and the account is emailed via
the editable `new_device_signin` trigger (time, browser/OS, and the country
only when Cloudflare already supplied it -- no IP geolocation service).
Device rows not seen for 400 days (the cookie's lifetime) are deleted when a
new one is added, and the alert is sent at most once per 10 minutes per
account for the same browser label (private windows and API clients have
no cookie, so each sign-in would otherwise add a row and an email).

The X-Client-* / X-Device-Token / X-Anon-Id headers are set by the Next
server, which calls backend:8000 directly. Caddy strips them from requests
to api.webmagicinformatica.com (see the Caddyfile), so they can't be forged
from the internet to make an alert look familiar.
"""

import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import Request
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.user import Role, User
from app.models.user_device import UserDevice
from app.services.mailer import trigger_email

IST = ZoneInfo("Asia/Kolkata")
TWO_FACTOR_ROLES = (Role.ADMIN, Role.INSTRUCTOR)
DEVICE_HEADER = "x-device-token"
UA_HEADER = "x-client-ua"
COUNTRY_HEADER = "x-client-country"
DEVICE_KEEP_DAYS = 400  # wm_device cookie lifetime
ALERT_QUIET_MINUTES = 10

_COUNTRIES = {
    "IN": "India", "US": "United States", "GB": "United Kingdom", "AE": "United Arab Emirates",
    "SG": "Singapore", "CA": "Canada", "AU": "Australia", "DE": "Germany", "NL": "Netherlands",
    "FR": "France", "IE": "Ireland", "SA": "Saudi Arabia", "QA": "Qatar", "NP": "Nepal",
    "BD": "Bangladesh", "LK": "Sri Lanka", "PK": "Pakistan", "MY": "Malaysia", "JP": "Japan",
}


def supports_two_factor(user: User) -> bool:
    return user.role in TWO_FACTOR_ROLES


def is_enabled(user: User) -> bool:
    return user.totp_enabled_at is not None


def clear_two_factor(user: User) -> None:
    """Switches two-step sign-in off for the account. Used by the disable
    route, Admin -> Users -> reset, and the reset_two_factor script (the way
    back in when no other admin can reset it)."""
    user.totp_failed_count = 0
    user.totp_locked_until = None
    user.totp_secret = None
    user.totp_pending_secret = None
    user.totp_enabled_at = None
    user.totp_last_step = None
    user.totp_backup_codes = None


# --- device cookie ---------------------------------------------------------


def _sign(device_id: str) -> str:
    key = get_settings().jwt_secret_key.encode("utf-8")
    return hmac.new(key, f"device:{device_id}".encode("utf-8"), hashlib.sha256).hexdigest()[:32]


def new_device_token() -> str:
    device_id = secrets.token_urlsafe(18)
    return f"{device_id}.{_sign(device_id)}"


def device_id_from_token(token: str | None) -> str | None:
    if not token or "." not in token or len(token) > 200:
        return None
    device_id, signature = token.rsplit(".", 1)
    if not device_id or not hmac.compare_digest(signature, _sign(device_id)):
        return None
    return device_id


def _device_hash(device_id: str) -> str:
    return hashlib.sha256(f"device-row:{device_id}".encode("utf-8")).hexdigest()


# --- user agent summary ----------------------------------------------------


def summarize_user_agent(ua: str | None) -> str:
    """'Chrome on Windows' style summary; never stores the raw string."""
    ua = ua or ""
    browser = "Unknown browser"
    for pattern, name in (
        (r"Edg(e|A|iOS)?/", "Edge"),
        (r"OPR/|Opera", "Opera"),
        (r"SamsungBrowser/", "Samsung Internet"),
        (r"Firefox/|FxiOS/", "Firefox"),
        (r"CriOS/|Chrome/", "Chrome"),
        (r"Safari/", "Safari"),
    ):
        if re.search(pattern, ua):
            browser = name
            break
    os_name = ""
    for pattern, name in (
        (r"iPhone|iPad|iPod", "iOS"),
        (r"Android", "Android"),
        (r"CrOS", "ChromeOS"),
        (r"Windows", "Windows"),
        (r"Mac OS X|Macintosh", "macOS"),
        (r"Linux", "Linux"),
    ):
        if re.search(pattern, ua):
            os_name = name
            break
    return f"{browser} on {os_name}" if os_name else browser


def place_from_country(code: str | None) -> str:
    code = (code or "").strip().upper()
    if not re.fullmatch(r"[A-Z]{2}", code) or code in {"XX", "T1"}:
        return ""
    return _COUNTRIES.get(code, code)


# --- sign-in bookkeeping ---------------------------------------------------


async def note_signin(db: AsyncSession, user: User, request: Request) -> str | None:
    """Call after a completed sign-in. Returns the device token the browser
    should keep (None for learners, who get neither cookie nor alert)."""
    if not supports_two_factor(user):
        return None

    token = request.headers.get(DEVICE_HEADER)
    device_id = device_id_from_token(token)
    if device_id is None:
        token = new_device_token()
        device_id = device_id_from_token(token)
    assert device_id is not None

    label = summarize_user_agent(request.headers.get(UA_HEADER) or request.headers.get("user-agent"))
    now = datetime.now(timezone.utc)
    device_hash = _device_hash(device_id)
    row = await db.scalar(
        select(UserDevice).where(UserDevice.user_id == user.id, UserDevice.device_hash == device_hash)
    )
    if row is not None:
        row.last_seen_at = now
        row.label = label[:120]
        await db.commit()
        return token

    # Same account, same browser label, a new row within the last 10
    # minutes: record the device but don't send another email.
    recent_same = await db.scalar(
        select(UserDevice.id)
        .where(
            UserDevice.user_id == user.id,
            UserDevice.label == label[:120],
            UserDevice.first_seen_at >= now - timedelta(minutes=ALERT_QUIET_MINUTES),
        )
        .limit(1)
    )
    await db.execute(
        delete(UserDevice).where(
            UserDevice.user_id == user.id, UserDevice.last_seen_at < now - timedelta(days=DEVICE_KEEP_DAYS)
        )
    )
    db.add(UserDevice(user_id=user.id, device_hash=device_hash, label=label[:120], first_seen_at=now, last_seen_at=now))
    await db.commit()
    if recent_same is not None:
        return token

    place = place_from_country(request.headers.get(COUNTRY_HEADER))
    site = get_settings().frontend_base_url.rstrip("/")
    security_path = "/admin/security" if user.role == Role.ADMIN else "/instructor/security"
    trigger_email(
        "new_device_signin",
        user.email,
        {
            "user_name": user.name,
            "signin_time": now.astimezone(IST).strftime("%a, %d %b %Y, %I:%M %p IST"),
            "device": label,
            "place": place or "Not available",
            "place_line": f"<li><strong>Approximate place:</strong> {place}</li>" if place else "",
            "security_url": f"{site}{security_path}",
            "forgot_url": f"{site}/forgot-password",
        },
        html_keys=frozenset({"place_line"}),
    )
    return token



def two_factor_reset_context(user: User, admin: User | None) -> dict[str, str]:
    site = get_settings().frontend_base_url.rstrip("/")
    security_path = "/admin/security" if user.role == Role.ADMIN else "/instructor/security"
    return {
        "user_name": user.name,
        "reset_time": datetime.now(timezone.utc).astimezone(IST).strftime("%a, %d %b %Y, %I:%M %p IST"),
        "reset_by": admin.name if admin is not None else "the site owner (server script)",
        "security_url": f"{site}{security_path}",
        "forgot_url": f"{site}/forgot-password",
    }


def notify_two_factor_reset(user: User, admin: User | None) -> None:
    """Tells the account that an admin switched its two-step sign-in off
    (Admin -> Users), so a reset done from a stolen admin session doesn't go
    unnoticed (editable `two_step_reset` trigger). The reset_two_factor
    script sends the same email awaited."""
    trigger_email("two_step_reset", user.email, two_factor_reset_context(user, admin))
