import contextvars
import hashlib
import logging
import re
import traceback as tb_module
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from sqlalchemy import delete, func, select, text, update

from app.database import AsyncSessionLocal
from app.models.email import EmailTrigger
from app.models.error_log import AppErrorLog

logger = logging.getLogger(__name__)

IST = ZoneInfo("Asia/Kolkata")

# P6-08: email the notify address when a new kind of error appears, at most
# once a day per kind. Editable in Admin > Email triggers.
ALERT_TRIGGER = "server_error_alert"
ALERT_EVERY = timedelta(hours=24)

# The backend's own package folder: frames from here are "app frames", the
# rest (FastAPI, SQLAlchemy, the standard library) are skipped when picking
# the place in our code an error came from.
_APP_DIR = Path(__file__).resolve().parent.parent
_THIS_FILE = Path(__file__).resolve()

# True while an alert email is being queued, and inherited by the email task
# (asyncio copies the context into it), so an error raised while sending the
# alert is logged but never alerts again.
_alerting: contextvars.ContextVar[bool] = contextvars.ContextVar("error_alerting", default=False)

_UUID = re.compile(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
_NUMBER = re.compile(r"(?<=/)\d+(?=/|$)")


def _normalise_path(path: str) -> str:
    """Fallback when the route template isn't known: ids out of the path, so
    /api/orders/3f2a... and /api/orders/91bc... are the same place."""
    return _NUMBER.sub("{id}", _UUID.sub("{id}", path.split("?", 1)[0]))


# Background sources whose `path` starts with a fixed label before ":" (the
# email trigger key, or what a Google sync was for), followed by personal data
# (an email address, an event summary). The label is part of the place; the
# rest never is.
_LABELLED_PATH_SOURCES = frozenset({"mail", "google_calendar", "google_contacts"})
_LABEL = re.compile(r"^[A-Za-z0-9_.-]{1,64}$")


def error_place(*, source: str, method: str = "", path: str = "", route: str | None = None) -> str:
    """Where an error happened, in words an admin recognises: the API route
    for a request ("GET /api/courses/{slug}"), else the background source and
    step ("premium_notifications · push"). For mail and Google syncs the label
    before ":" in the path is added ("mail · trigger · password_reset"), so
    different triggers are different kinds. The rest of a background path
    (email addresses, ids) is left out on purpose: it differs on every run and
    can be personal data."""
    if source == "http":
        return f"{method} {route or _normalise_path(path)}".strip()
    place = f"{source} · {method}" if method else source
    if source in _LABELLED_PATH_SOURCES and ":" in path:
        label = path.split(":", 1)[0].strip()
        if _LABEL.match(label):
            place = f"{place} · {label}"
    return place


def top_app_frame(exc: BaseException) -> str:
    """The innermost frame of our own code in the traceback, as
    "services/mailer.py:send_email" (no line number, so a deploy that moves
    code around doesn't make every known error look new)."""
    found = ""
    for frame in tb_module.extract_tb(exc.__traceback__):
        try:
            file = Path(frame.filename).resolve()
        except (OSError, ValueError):
            continue
        if file == _THIS_FILE or _APP_DIR not in file.parents:
            continue
        found = f"{file.relative_to(_APP_DIR).as_posix()}:{frame.name}"
    return found


_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_LONG_NUMBER = re.compile(r"\+?\d[\d\s-]{7,}\d")
# Where database drivers start echoing the values bound to a query, which can
# be a learner's email, phone or name.
_BOUND_START = re.compile(r"invalid input for query argument \$\d+|\[parameters:|\[SQL:|DETAIL:")


def safe_message(message: str, limit: int = 300) -> str:
    """The first line of an error message with bound query values, email
    addresses and phone-like numbers taken out, for an alert email that uses
    {{message}}. The full message stays in Admin > Error log."""
    line = message.strip().splitlines()[0] if message.strip() else ""
    found = _BOUND_START.search(line)
    if found:
        # Keep "invalid input for query argument $1" (says what went wrong),
        # drop everything after it: that's where the values are.
        kept = found.group(0) if found.group(0).startswith("invalid input") else ""
        line = f"{line[: found.start()]}{kept}".rstrip(" :") + " (values hidden)"
    line = _LONG_NUMBER.sub("[number]", _EMAIL.sub("[email]", line))
    return line[:limit] or "(no message)"


def fingerprint_for(error_type: str, place: str, frame: str) -> str:
    return hashlib.sha1(f"{error_type}|{place}|{frame}".encode()).hexdigest()


def _ist(dt: datetime) -> str:
    local = dt.astimezone(IST)
    return local.strftime("%d %b %Y, %I:%M %p IST").lstrip("0").replace(", 0", ", ")


# "Clear errors before" dates outside this range can't become an India-time
# timestamp the database accepts (year 1 at +05:30 is out of range).
MIN_DAY = date(2000, 1, 1)
MAX_DAY = date(9998, 12, 31)


def ist_day_start(day: date) -> datetime:
    """Start of an India calendar day, for "clear errors before <date>"."""
    return datetime.combine(day, time.min, tzinfo=IST)


async def record_error(
    exc: Exception, *, source: str, method: str = "", path: str = "", route: str | None = None
) -> None:
    """Best-effort persistence of an unhandled exception to app_error_logs,
    visible at /admin/errors. Uses its own session rather than a request-scoped
    one, since the exception may have left the caller's session unusable.
    Swallows its own failures -- logging a crash must never itself crash the
    caller.

    `route`: the matched route template for a request (e.g.
    "/api/courses/{slug}"), so the error groups by route and not by URL.

    Then (P6-08) emails the notify address if no error of the same kind was
    emailed in the last 24 hours. The alert reuses this session (one pooled
    connection, as before) and can never raise."""
    try:
        async with AsyncSessionLocal() as session:
            error_type = type(exc).__name__
            place = error_place(source=source, method=method, path=path, route=route)
            frame = top_app_frame(exc)
            row = AppErrorLog(
                source=source,
                method=method,
                path=path,
                error_type=error_type,
                message=str(exc)[:2000],
                traceback="".join(tb_module.format_exception(exc))[:10000],
                fingerprint=fingerprint_for(error_type, place, frame),
            )
            session.add(row)
            await session.commit()

            if _alerting.get() or (source == "mail" and path.startswith(f"{ALERT_TRIGGER}:")):
                return
            try:
                await _maybe_alert(session, row, place=place, frame=frame)
            except Exception:
                await session.rollback()
                logger.exception("failed to send server error alert")
    except Exception:
        logger.exception("failed to persist error log")


ALERT_LOCK_NS = 0x45525241  # 'ERRA'


async def _maybe_alert(session, row: AppErrorLog, *, place: str, frame: str) -> bool:
    """Queues the alert email for `row` unless one for the same fingerprint
    went out in the last 24 hours. Returns whether an email was queued."""
    from app.services.mailer import get_notify_email, trigger_email  # mailer imports this module

    fingerprint = row.fingerprint
    # One alert per kind even when the same error hits several requests at
    # once: the check-and-mark below runs under a per-fingerprint lock.
    # Two-key form in our own namespace ('ERRA') so it can't collide with the
    # single-key locks other jobs hold; try-lock so a burst of the same error
    # doesn't queue up on it: whoever holds the lock is already alerting.
    got = await session.scalar(
        text("SELECT pg_try_advisory_xact_lock(:ns, hashtext(:fp))"), {"ns": ALERT_LOCK_NS, "fp": fingerprint}
    )
    if not got:
        await session.rollback()
        return False
    now = datetime.now(timezone.utc)
    recently = await session.scalar(
        select(AppErrorLog.id)
        .where(AppErrorLog.fingerprint == fingerprint, AppErrorLog.alerted_at >= now - ALERT_EVERY)
        .limit(1)
    )
    if recently is not None:
        await session.rollback()
        return False
    enabled = await session.scalar(select(EmailTrigger.is_enabled).where(EmailTrigger.key == ALERT_TRIGGER))
    to_email = await get_notify_email(session) if enabled else None
    if not to_email:
        await session.rollback()
        return False

    first_seen, count = (
        await session.execute(
            select(func.min(AppErrorLog.created_at), func.count()).where(AppErrorLog.fingerprint == fingerprint)
        )
    ).one()
    await session.execute(update(AppErrorLog).where(AppErrorLog.id == row.id).values(alerted_at=now))
    await session.commit()

    from app.services.notifications import site_url

    context = {
        "error_type": row.error_type,
        "place": place,
        "code_location": frame or "outside the app's code",
        "message": safe_message(row.message),
        "first_seen": _ist(first_seen or row.created_at),
        "last_seen": _ist(row.created_at),
        "count": str(count or 1),
        "errors_url": site_url("/admin/errors"),
    }
    token = _alerting.set(True)
    try:
        # Every value is plain text: html_keys=frozenset() escapes them all.
        trigger_email(ALERT_TRIGGER, to_email, context, html_keys=frozenset())
    finally:
        _alerting.reset(token)
    return True


async def clear_errors_before(session, before: date | None) -> int:
    """Deletes error log rows older than the start of `before` (India date),
    or every row when `before` is None. Returns how many were deleted; the
    caller commits."""
    query = delete(AppErrorLog)
    if before is not None:
        query = query.where(AppErrorLog.created_at < ist_day_start(before))
    result = await session.execute(query)
    return result.rowcount or 0


async def count_errors_before(session, before: date | None) -> int:
    query = select(func.count()).select_from(AppErrorLog)
    if before is not None:
        query = query.where(AppErrorLog.created_at < ist_day_start(before))
    return await session.scalar(query) or 0
