from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.db_backup import BackupFrequency, BackupStatus, BackupTrigger


class BackupSettingsRead(BaseModel):
    is_enabled: bool
    frequency: BackupFrequency
    hour_utc: int
    retention_count: int
    updated_at: datetime

    model_config = {"from_attributes": True}


class BackupSettingsUpdate(BaseModel):
    is_enabled: bool | None = None
    frequency: BackupFrequency | None = None
    hour_utc: int | None = Field(default=None, ge=0, le=23)
    retention_count: int | None = Field(default=None, ge=1, le=100)


class DbBackupRead(BaseModel):
    id: UUID
    status: BackupStatus
    trigger: BackupTrigger
    size_bytes: int | None
    error_message: str | None
    started_at: datetime
    finished_at: datetime | None

    model_config = {"from_attributes": True}
