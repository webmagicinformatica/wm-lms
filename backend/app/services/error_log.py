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


def error_place(*, source: str, method: str = "", path: str = "", route: str | None = None) -> str:
    """Where an error happened, in words an admin recognises: the API route
    for a request ("GET /api/courses/{slug}"), else the background source and
    step ("premium_notifications · push"). Request paths and ids are left out
    of background places on purpose: they differ on every run."""
    if source == "http":
        return f"{method} {route or _normalise_path(path)}".strip()
    return f"{source} · {method}" if method else source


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


def fingerprint_for(error_type: str, place: str, frame: str) -> str:
    return hashlib.sha1(f"{error_type}|{place}|{frame}".encode()).hexdigest()


def _ist(dt: datetime) -> str:
    local = dt.astimezone(IST)
    return local.strftime("%d %b %Y, %I:%M %p IST").lstrip("0").replace(", 0", ", ")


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


async def _maybe_alert(session, row: AppErrorLog, *, place: str, frame: str) -> bool:
    """Queues the alert email for `row` unless one for the same fingerprint
    went out in the last 24 hours. Returns whether an email was queued."""
    from app.services.mailer import get_notify_email, trigger_email  # mailer imports this module

    fingerprint = row.fingerprint
    # One alert per kind even when the same error hits several requests at
    # once: the check-and-mark below runs under a per-fingerprint lock.
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtext(:fp))"), {"fp": fingerprint})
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

    message = row.message.strip().splitlines()[0] if row.message.strip() else "(no message)"
    context = {
        "error_type": row.error_type,
        "place": place,
        "code_location": frame or "outside the app's code",
        "message": message[:300],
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
