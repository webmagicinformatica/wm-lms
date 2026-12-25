import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.config import get_settings
from app.services.availability import generate_all_slots
from app.services.db_backup import fail_orphaned_backups_on_startup, maybe_run_scheduled_backup
from app.services.daily_report import maybe_send_daily_report
from app.services.error_log import record_error
from app.services.icon_tone import classify_pending_tools
from app.services.razorpay_client import PAYMENT_SLOW_CODE, PAYMENT_SLOW_MESSAGE, RazorpayUnavailable
from app.services.career_tools import maybe_send_weekly_alerts
from app.services.course_studio.worker import course_studio_loop
from app.services.job_feed import maybe_run_daily as maybe_run_job_feed
from app.services.notifications import run_inactivity_reminders
from app.services.payment_settlement import reconcile_loop as payment_reconcile_loop
from app.services.premium_notifications import run_premium_notifications

settings = get_settings()
logger = logging.getLogger(__name__)

BACKUP_CHECK_INTERVAL_SECONDS = 60 * 60  # check hourly whether a scheduled backup is due
SLOT_GENERATION_CHECK_INTERVAL_SECONDS = 60 * 60 * 6  # top up the rolling availability window


async def _db_backup_loop() -> None:
    """Runs for the life of the process. Checks once an hour whether a
    scheduled DB backup is due per the admin-configured backup_settings row
    (see app.services.db_backup), and if so, runs it."""
    try:
        # Single process: any RUNNING row at startup was cut off by a restart.
        await fail_orphaned_backups_on_startup()
    except Exception as exc:
        logger.exception("could not clear interrupted backups on startup")
        await record_error(exc, source="backup_loop")
    while True:
        try:
            await maybe_run_scheduled_backup()
        except Exception as exc:
            logger.exception("scheduled database backup failed, will retry next hour")
            await record_error(exc, source="backup_loop")
        await asyncio.sleep(BACKUP_CHECK_INTERVAL_SECONDS)


async def _slot_generation_loop() -> None:
    """Runs for the life of the process. Every 6 hours, materializes real
    InstructorSlot/AdvisorSlot rows for the next GENERATION_WINDOW_DAYS from
    every active recurring availability rule (see app.services.availability)
    -- idempotent, so re-running just tops up the rolling window rather than
    duplicating anything."""
    while True:
        try:
            await generate_all_slots()
        except Exception as exc:
            logger.exception("availability slot generation failed, will retry next cycle")
            await record_error(exc, source="slot_generation_loop")
        await asyncio.sleep(SLOT_GENERATION_CHECK_INTERVAL_SECONDS)


NOTIFICATION_CHECK_INTERVAL_SECONDS = 3600
ICON_TONE_CHECK_INTERVAL_SECONDS = 600


async def _icon_tone_loop() -> None:
    """UI-02: every 10 minutes, measure tool logos that are new or changed since
    they were last measured (whoever changed them: admin page, scripts, SQL),
    so dark logos flip in the dark theme and light ones in the light theme."""
    from app.database import AsyncSessionLocal

    while True:
        try:
            async with AsyncSessionLocal() as db:
                await classify_pending_tools(db)
        except Exception as exc:
            logger.exception("icon tone sweep failed, will retry next cycle")
            await record_error(exc, source="icon_tone_loop")
        await asyncio.sleep(ICON_TONE_CHECK_INTERVAL_SECONDS)


async def _inactivity_reminder_loop() -> None:
    """Hourly check; run_inactivity_reminders itself makes sure the
    come-back reminders go out at most once a day, in the morning (IST)."""
    while True:
        try:
            await run_inactivity_reminders()
        except Exception as exc:
            logger.exception("inactivity reminders failed, will retry next cycle")
            await record_error(exc, source="inactivity_reminder_loop")
        try:
            await maybe_send_daily_report()
        except Exception as exc:
            logger.exception("daily report check failed, will retry next cycle")
            await record_error(exc, source="daily_report_loop")
        try:
            # Company career pages -> AI review -> admin approval queue, daily after 06:00 IST.
            await maybe_run_job_feed()
        except Exception as exc:
            logger.exception("job feed failed, will retry next cycle")
            await record_error(exc, source="job_feed_loop")
        try:
            # Premium members' weekly "new jobs for you" email, Mondays after 09:00 IST.
            await maybe_send_weekly_alerts()
        except Exception as exc:
            logger.exception("weekly job alerts failed, will retry next cycle")
            await record_error(exc, source="job_alerts_loop")
        try:
            # Premium expiry reminders, first-week tips, application follow-ups
            # and held-back job alerts (one Premium email a day, never 21:00-08:00 IST).
            await run_premium_notifications()
        except Exception as exc:
            logger.exception("premium notifications failed, will retry next cycle")
            await record_error(exc, source="premium_notifications_loop")
        await asyncio.sleep(NOTIFICATION_CHECK_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    tasks = [
        asyncio.create_task(_db_backup_loop()),
        asyncio.create_task(_slot_generation_loop()),
        asyncio.create_task(_inactivity_reminder_loop()),
        # AI course studio: one generation step at a time (Phase 8).
        asyncio.create_task(course_studio_loop()),
        # PAY-01: settle recent orders Razorpay says were paid (lost verify/webhook).
        asyncio.create_task(payment_reconcile_loop()),
        # UI-02: tool logos readable in both themes.
        asyncio.create_task(_icon_tone_loop()),
    ]
    yield
    for task in tasks:
        task.cancel()


_docs = settings.enable_api_docs
app = FastAPI(
    title="LMS API",
    lifespan=lifespan,
    docs_url="/docs" if _docs else None,
    redoc_url="/redoc" if _docs else None,
    openapi_url="/openapi.json" if _docs else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.exception_handler(RazorpayUnavailable)
async def razorpay_unavailable_handler(request: Request, exc: RazorpayUnavailable) -> JSONResponse:
    """Razorpay didn't answer after create_order's retries: the buyer gets a
    clear "try again" (503, shown as is by the checkout buttons), and it is
    still logged to /admin/errors so slow spells stay visible. Nothing was
    charged: the buyer never reached the payment window."""
    logger.warning("razorpay unavailable on %s %s", request.method, request.url.path)
    route = getattr(request.scope.get("route"), "path", None)
    await record_error(exc, source="razorpay", method=request.method, path=request.url.path, route=route)
    return JSONResponse(status_code=503, content={"detail": PAYMENT_SLOW_MESSAGE, "code": PAYMENT_SLOW_CODE})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catches anything that escapes route handlers uncaught (a genuine bug,
    not an intentional HTTPException -- FastAPI's own HTTPException handler
    takes precedence over this one). Logs it to app_error_logs so it's
    visible at /admin/errors, then still returns a plain 500."""
    logger.exception("unhandled exception on %s %s", request.method, request.url.path)
    # The matched route template ("/api/courses/{slug}") groups the error by
    # route rather than by URL for the alert emails (P6-08).
    route = getattr(request.scope.get("route"), "path", None)
    await record_error(exc, source="http", method=request.method, path=request.url.path, route=route)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
