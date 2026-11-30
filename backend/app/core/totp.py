"""Time-based one-time passwords (RFC 6238) for two-step sign-in (P6-07).

Standard-library only: HMAC-SHA1, 30-second steps, 6 digits -- what Google
Authenticator, Microsoft Authenticator, 1Password, Authy etc. expect. The QR
code for setup is drawn with reportlab's QR encoder (already a dependency
for certificates) as one compact SVG path.

Backup codes are 10 random characters (shown as xxxxx-xxxxx), stored only as
an HMAC-SHA256 keyed with the server secret, and each works once.
"""

import base64
import hashlib
import hmac
import secrets
import struct
import time
from urllib.parse import quote, urlencode

from app.config import get_settings

DIGITS = 6
STEP_SECONDS = 30
# Accept the previous and next step too (clock drift of up to ~30 s).
DRIFT_STEPS = 1
ISSUER = "WebMagic Informatica"

BACKUP_CODE_COUNT = 10
_BACKUP_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"  # no 0/o/1/l/i


def new_secret() -> str:
    """160-bit random secret, base32 without padding (what apps expect)."""
    return base64.b32encode(secrets.token_bytes(20)).decode("ascii").rstrip("=")


def _code_at(secret: str, step: int) -> str:
    key = base64.b32decode(secret + "=" * (-len(secret) % 8), casefold=True)
    digest = hmac.new(key, struct.pack(">Q", step), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    value = struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF
    return str(value % 10**DIGITS).zfill(DIGITS)


def current_step(now: float | None = None) -> int:
    return int((time.time() if now is None else now) // STEP_SECONDS)


def code_for(secret: str, now: float | None = None) -> str:
    """The code an authenticator shows right now (used by tests)."""
    return _code_at(secret, current_step(now))


def verify_code(secret: str, code: str, last_used_step: int | None, now: float | None = None) -> int | None:
    """Returns the matched time step, or None. A step at or before
    `last_used_step` never matches, so a code can't be replayed (including
    within its own 30 seconds)."""
    code = "".join(ch for ch in (code or "") if ch.isdigit())
    if len(code) != DIGITS or not secret:
        return None
    step = current_step(now)
    matched = None
    for candidate in range(step - DRIFT_STEPS, step + DRIFT_STEPS + 1):
        if last_used_step is not None and candidate <= last_used_step:
            continue
        if hmac.compare_digest(_code_at(secret, candidate), code):
            matched = candidate
    return matched


def provisioning_uri(secret: str, account: str) -> str:
    label = quote(f"{ISSUER}:{account}", safe="@:")
    params = urlencode({"secret": secret, "issuer": ISSUER, "digits": DIGITS, "period": STEP_SECONDS})
    return f"otpauth://totp/{label}?{params}"


def qr_svg_path(text: str) -> tuple[int, str]:
    """(size in modules, SVG path data) for a QR code of `text`, drawn as
    unit squares on a size x size grid (render with a viewBox of
    `-4 -4 size+8 size+8` for the quiet zone)."""
    from reportlab.graphics.barcode import qrencoder

    qr = qrencoder.QRCode(None, qrencoder.QRErrorCorrectLevel.M)
    qr.addData(text)
    qr.make()
    size = qr.getModuleCount()
    parts: list[str] = []
    for row in range(size):
        col = 0
        while col < size:
            if qr.isDark(row, col):
                start = col
                while col < size and qr.isDark(row, col):
                    col += 1
                parts.append(f"M{start} {row}h{col - start}v1h-{col - start}z")
            else:
                col += 1
    return size, "".join(parts)


def new_backup_codes() -> list[str]:
    codes = []
    for _ in range(BACKUP_CODE_COUNT):
        raw = "".join(secrets.choice(_BACKUP_ALPHABET) for _ in range(10))
        codes.append(f"{raw[:5]}-{raw[5:]}")
    return codes


def normalize_backup_code(code: str) -> str:
    return "".join(ch for ch in (code or "").lower() if ch.isalnum())


def hash_backup_code(code: str) -> str:
    key = get_settings().jwt_secret_key.encode("utf-8")
    return hmac.new(key, b"backup:" + normalize_backup_code(code).encode("utf-8"), hashlib.sha256).hexdigest()


def looks_like_totp(code: str) -> bool:
    digits = "".join(ch for ch in (code or "") if ch.isdigit())
    return len(digits) == DIGITS and len(normalize_backup_code(code)) == DIGITS
