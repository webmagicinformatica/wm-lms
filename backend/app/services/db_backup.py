import asyncio
import logging
import os
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import AsyncSessionLocal
from app.models.db_backup import BackupFrequency, BackupSettings, BackupStatus, BackupTrigger, DbBackup
from app.services.storage import delete_blob, upload_bytes

logger = logging.getLogger(__name__)

# Minimum hours that must have elapsed since the last backup before a
# scheduled one is due again, keyed by the configured frequency. Slightly
# under the "exact" period (24h/7d/30d) so an hourly check loop can't drift
# past the due hour and skip a day.
_FREQUENCY_MIN_HOURS = {
    BackupFrequency.DAILY: 20,
    BackupFrequency.WEEKLY: 24 * 6,
    BackupFrequency.MONTHLY: 24 * 27,
}

# A RUNNING row older than this is assumed orphaned (e.g. the process
# restarted mid-dump) and is marked FAILED so it no longer blocks new runs.
RUNNING_BACKUP_STALE_AFTER = timedelta(hours=2)
_INTERRUPTED_MESSAGE = "Interrupted: the server stopped before this backup finished."


class BackupAlreadyRunning(Exception):
    """Another backup holds the single RUNNING slot (enforced in the DB by
    the uq_db_backups_one_running partial unique index)."""


async def fail_orphaned_backups(db: AsyncSession, *, older_than: timedelta | None = None) -> int:
    """Marks RUNNING rows FAILED -- all of them (on startup, when no dump can
    still be in progress in this single-process app) or only those older
    than ``older_than``. Returns how many rows were updated."""
    now = datetime.now(timezone.utc)
    stmt = update(DbBackup).where(DbBackup.status == BackupStatus.RUNNING)
    if older_than is not None:
        stmt = stmt.where(DbBackup.started_at < now - older_than)
    result = await db.execute(
        stmt.values(status=BackupStatus.FAILED, error_message=_INTERRUPTED_MESSAGE, finished_at=now)
    )
    await db.commit()
    return result.rowcount or 0


async def fail_orphaned_backups_on_startup() -> None:
    async with AsyncSessionLocal() as db:
        count = await fail_orphaned_backups(db)
    if count:
        logger.warning("marked %d interrupted backup(s) as FAILED on startup", count)


async def get_backup_settings(db: AsyncSession) -> BackupSettings | None:
    return await db.scalar(select(BackupSettings).limit(1))


def _pg_dump_args() -> tuple[list[str], dict[str, str]]:
    """Translates DATABASE_URL (postgresql+asyncpg://user:pass@host:port/db)
    into pg_dump CLI args + a PGPASSWORD env var, since pg_dump speaks plain
    libpq rather than SQLAlchemy's asyncpg driver URL."""
    url = urlsplit(get_settings().database_url.replace("postgresql+asyncpg://", "postgresql://"))
    args = [
        "pg_dump",
        "-h", url.hostname or "localhost",
        "-p", str(url.port or 5432),
        "-U", url.username or "postgres",
        "-Fc",
        (url.path or "/").lstrip("/"),
    ]
    env = dict(os.environ)
    if url.password:
        env["PGPASSWORD"] = url.password
    return args, env


async def _dump_database() -> bytes:
    args, env = _pg_dump_args()
    proc = await asyncio.create_subprocess_exec(
        *args, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE, env=env
    )
    stdout, stderr = await proc.communicate()
    if proc.returncode != 0:
        raise RuntimeError(stderr.decode(errors="replace")[:2000] or "pg_dump failed")
    return stdout


def backup_blob_name(backup_id: UUID) -> str:
    return f"db-backups/{backup_id}.dump"


async def _apply_retention(db: AsyncSession, retention_count: int) -> None:
    """Deletes the oldest successful backups (blob + row) beyond
    retention_count, keeping storage bounded regardless of how often
    scheduled/manual backups run."""
    rows = list(
        await db.scalars(
            select(DbBackup)
            .where(DbBackup.status == BackupStatus.SUCCESS)
            .order_by(DbBackup.started_at.desc())
        )
    )
    for stale in rows[retention_count:]:
        if stale.blob_name:
            try:
                delete_blob(stale.blob_name)
            except Exception:
                logger.exception("failed to delete stale backup blob %s", stale.blob_name)
        await db.delete(stale)
    if len(rows) > retention_count:
        await db.commit()


async def start_backup_record(db: AsyncSession, trigger: BackupTrigger) -> DbBackup:
    """Inserts the RUNNING log row a backup run will fill in. Split from
    perform_backup so the manual "Run backup now" route can return
    immediately and let the UI poll the row's status while pg_dump runs.
    Raises BackupAlreadyRunning if another backup is in progress."""
    await fail_orphaned_backups(db, older_than=RUNNING_BACKUP_STALE_AFTER)
    record = DbBackup(status=BackupStatus.RUNNING, trigger=trigger)
    db.add(record)
    try:
        await db.commit()
    except IntegrityError as exc:
        # The partial unique index allows only one RUNNING row: a manual or
        # scheduled backup is already in progress.
        await db.rollback()
        raise BackupAlreadyRunning() from exc
    await db.refresh(record)
    return record


async def _finish_backup(db: AsyncSession, record: DbBackup) -> DbBackup:
    try:
        data = await _dump_database()
        blob_name = backup_blob_name(record.id)
        # The Azure SDK client is synchronous -- keep it off the event loop.
        await asyncio.to_thread(upload_bytes, blob_name, data, "application/octet-stream")
        record.status = BackupStatus.SUCCESS
        record.blob_name = blob_name
        record.size_bytes = len(data)
    except Exception as exc:
        logger.exception("database backup failed")
        record.status = BackupStatus.FAILED
        record.error_message = str(exc)[:2000]
    record.finished_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(record)

    settings = await get_backup_settings(db)
    if settings is not None:
        await _apply_retention(db, settings.retention_count)
    return record


async def perform_backup(backup_id: UUID) -> None:
    """Background-task entry point: runs the dump for an existing RUNNING
    row in its own DB session (the request's session is closed by then)."""
    async with AsyncSessionLocal() as db:
        record = await db.get(DbBackup, backup_id)
        if record is None or record.status != BackupStatus.RUNNING:
            return
        await _finish_backup(db, record)


async def run_backup(db: AsyncSession, trigger: BackupTrigger) -> DbBackup:
    record = await start_backup_record(db, trigger)
    return await _finish_backup(db, record)


async def maybe_run_scheduled_backup() -> None:
    """Called hourly from the app.main background loop. Runs a scheduled
    backup once the configured hour_utc is reached and enough time has
    elapsed since the last one for the configured frequency -- avoids
    needing a real cron/APScheduler dependency for a once-a-day-at-most job."""
    async with AsyncSessionLocal() as db:
        settings = await get_backup_settings(db)
        if settings is None or not settings.is_enabled:
            return
        now = datetime.now(timezone.utc)
        if now.hour != settings.hour_utc:
            return

        last = await db.scalar(select(DbBackup).order_by(DbBackup.started_at.desc()).limit(1))
        if last is not None:
            elapsed_hours = (now - last.started_at).total_seconds() / 3600
            if elapsed_hours < _FREQUENCY_MIN_HOURS[settings.frequency]:
                return

        try:
            await run_backup(db, BackupTrigger.SCHEDULED)
        except BackupAlreadyRunning:
            logger.info("scheduled backup skipped: another backup is already running")
