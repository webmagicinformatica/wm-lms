from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.db_backup import BackupSettings, BackupStatus, BackupTrigger, DbBackup
from app.models.user import Role, User
from app.schemas.db_backup import BackupSettingsRead, BackupSettingsUpdate, DbBackupRead
from app.services.db_backup import perform_backup, start_backup_record
from app.services.storage import delete_blob, open_blob_download

# A RUNNING row older than this is assumed orphaned (e.g. the process
# restarted mid-dump) and no longer blocks a new manual run.
RUNNING_BACKUP_STALE_AFTER = timedelta(hours=2)

router = APIRouter(prefix="/api/admin/backups", tags=["admin-backups"])


async def _get_settings_row(db: AsyncSession) -> BackupSettings:
    settings = await db.scalar(select(BackupSettings).limit(1))
    if settings is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Backup settings not found")
    return settings


async def _get_backup_or_404(db: AsyncSession, backup_id: UUID) -> DbBackup:
    backup = await db.get(DbBackup, backup_id)
    if backup is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Backup not found")
    return backup


@router.get("/settings", response_model=BackupSettingsRead)
async def get_backup_settings_route(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> BackupSettings:
    return await _get_settings_row(db)


@router.put("/settings", response_model=BackupSettingsRead)
async def update_backup_settings_route(
    payload: BackupSettingsUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> BackupSettings:
    settings = await _get_settings_row(db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(settings, field, value)
    await db.commit()
    await db.refresh(settings)
    return settings


@router.get("", response_model=Page[DbBackupRead])
async def list_backups(
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[DbBackupRead]:
    query = select(DbBackup).order_by(DbBackup.started_at.desc(), DbBackup.id)
    backups, total = await paginate_scalars(db, query, page_params)
    return Page[DbBackupRead](
        items=[DbBackupRead.model_validate(b) for b in backups],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.post("/run", response_model=DbBackupRead, status_code=status.HTTP_202_ACCEPTED)
async def run_backup_now(
    background_tasks: BackgroundTasks,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> DbBackup:
    """Starts a backup and returns its RUNNING row immediately; pg_dump and
    the upload run as a background task. Poll GET /{id} (or the list) for
    the final SUCCESS/FAILED status."""
    in_progress = await db.scalar(
        select(DbBackup.id).where(
            DbBackup.status == BackupStatus.RUNNING,
            DbBackup.started_at > datetime.now(timezone.utc) - RUNNING_BACKUP_STALE_AFTER,
        )
    )
    if in_progress is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="A backup is already running.")
    record = await start_backup_record(db, BackupTrigger.MANUAL)
    background_tasks.add_task(perform_backup, record.id)
    return record


@router.get("/{backup_id}", response_model=DbBackupRead)
async def get_backup(
    backup_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> DbBackup:
    return await _get_backup_or_404(db, backup_id)


@router.get("/{backup_id}/download")
async def download_backup(
    backup_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    backup = await _get_backup_or_404(db, backup_id)
    if not backup.blob_name:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Backup has no file to download")
    # Stream the blob in chunks rather than buffering the whole dump in
    # memory. Opening the download is a blocking SDK call, so it runs in the
    # threadpool; StreamingResponse iterates the sync chunk iterator in the
    # threadpool too, keeping the event loop free.
    downloader = await run_in_threadpool(open_blob_download, backup.blob_name)
    filename = f"backup-{backup.started_at:%Y%m%d-%H%M%S}.dump"
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    if downloader.size is not None:
        headers["Content-Length"] = str(downloader.size)
    return StreamingResponse(downloader.chunks(), media_type="application/octet-stream", headers=headers)


@router.delete("/{backup_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_backup(
    backup_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    backup = await _get_backup_or_404(db, backup_id)
    if backup.blob_name:
        try:
            await run_in_threadpool(delete_blob, backup.blob_name)
        except Exception:
            pass
    await db.delete(backup)
    await db.commit()
