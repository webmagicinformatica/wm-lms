import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class AppErrorLog(Base):
    """Append-only record of unhandled exceptions -- written by the global
    FastAPI exception handler (app.main) for request failures, and by the
    background loops (db backup, slot generation) for scheduled-task
    failures. Visible at /admin/errors. Deliberately does not capture
    expected 4xx HTTPExceptions, only genuine crashes."""

    __tablename__ = "app_error_logs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    source: Mapped[str] = mapped_column(String(64), default="http", index=True)
    method: Mapped[str] = mapped_column(String(10), default="")
    path: Mapped[str] = mapped_column(String(500), default="")
    error_type: Mapped[str] = mapped_column(String(255))
    message: Mapped[str] = mapped_column(Text, default="")
    traceback: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )
