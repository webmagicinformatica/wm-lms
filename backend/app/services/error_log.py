import logging
import traceback as tb_module

from app.database import AsyncSessionLocal
from app.models.error_log import AppErrorLog

logger = logging.getLogger(__name__)


async def record_error(exc: Exception, *, source: str, method: str = "", path: str = "") -> None:
    """Best-effort persistence of an unhandled exception to app_error_logs,
    visible at /admin/errors. Uses its own session rather than a request-scoped
    one, since the exception may have left the caller's session unusable.
    Swallows its own failures -- logging a crash must never itself crash the
    caller."""
    try:
        async with AsyncSessionLocal() as session:
            session.add(
                AppErrorLog(
                    source=source,
                    method=method,
                    path=path,
                    error_type=type(exc).__name__,
                    message=str(exc)[:2000],
                    traceback="".join(tb_module.format_exception(exc))[:10000],
                )
            )
            await session.commit()
    except Exception:
        logger.exception("failed to persist error log")
