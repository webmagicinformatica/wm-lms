import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import BigInteger, Boolean, DateTime, Enum, Index, Integer, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class BackupFrequency(str, enum.Enum):
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"
    MONTHLY = "MONTHLY"


class BackupTrigger(str, enum.Enum):
    MANUAL = "MANUAL"
    SCHEDULED = "SCHEDULED"


class BackupStatus(str, enum.Enum):
    RUNNING = "RUNNING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"


class BackupSettings(Base):
    """Single global row configuring the scheduled DB backup job -- mirrors
    the smtp_settings singleton pattern (see app.models.email). Admin-
    editable at /admin/backups. The background loop in app.main checks this
    once an hour to decide whether a scheduled backup is due."""

    __tablename__ = "backup_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    frequency: Mapped[BackupFrequency] = mapped_column(
        Enum(BackupFrequency, name="backup_frequency"), default=BackupFrequency.DAILY
    )
    hour_utc: Mapped[int] = mapped_column(Integer, default=2)
    retention_count: Mapped[int] = mapped_column(Integer, default=7)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class DbBackup(Base):
    """One row per backup attempt (manual or scheduled). The dump itself is
    a pg_dump custom-format (-Fc) file uploaded to Azure Blob Storage under
    blob_name; this table is just the log + pointer, download streams the
    blob back through an authenticated backend route (see
    app.services.storage.download_bytes) since the storage account has
    anonymous access disabled."""

    __tablename__ = "db_backups"
    # At most one RUNNING backup at a time (manual or scheduled): a second
    # insert fails, which start_backup_record turns into BackupAlreadyRunning.
    __table_args__ = (
        Index(
            "uq_db_backups_one_running",
            "status",
            unique=True,
            postgresql_where=text("status = 'RUNNING'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    status: Mapped[BackupStatus] = mapped_column(Enum(BackupStatus, name="db_backup_status"))
    trigger: Mapped[BackupTrigger] = mapped_column(Enum(BackupTrigger, name="db_backup_trigger"))
    blob_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    size_bytes: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
