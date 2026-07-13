import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.config import get_settings
from app.services.db_backup import maybe_run_scheduled_backup
from app.services.google_reviews import needs_sync, sync_reviews_to_db

settings = get_settings()
logger = logging.getLogger(__name__)

REVIEW_SYNC_CHECK_INTERVAL_SECONDS = 60 * 60 * 24  # check daily whether a month has passed
BACKUP_CHECK_INTERVAL_SECONDS = 60 * 60  # check hourly whether a scheduled backup is due


async def _review_sync_loop() -> None:
    """Runs for the life of the process. Checks once a day whether it's been
    a month since the last successful Google reviews sync, and if so, runs
    it. No-op if GOOGLE_PLACES_API_KEY isn't configured."""
    while True:
        try:
            if await needs_sync():
                count = await sync_reviews_to_db()
                if count:
                    logger.info("google reviews sync: stored %d reviews", count)
        except Exception:
            logger.exception("google reviews sync failed, will retry tomorrow")
        await asyncio.sleep(REVIEW_SYNC_CHECK_INTERVAL_SECONDS)


async def _db_backup_loop() -> None:
    """Runs for the life of the process. Checks once an hour whether a
    scheduled DB backup is due per the admin-configured backup_settings row
    (see app.services.db_backup), and if so, runs it."""
    while True:
        try:
            await maybe_run_scheduled_backup()
        except Exception:
            logger.exception("scheduled database backup failed, will retry next hour")
        await asyncio.sleep(BACKUP_CHECK_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    tasks = [asyncio.create_task(_review_sync_loop()), asyncio.create_task(_db_backup_loop())]
    yield
    for task in tasks:
        task.cancel()


app = FastAPI(title="LMS API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
