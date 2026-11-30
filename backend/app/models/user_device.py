import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class UserDevice(Base):
    """Browsers an admin or instructor has signed in from (P6-07). The
    browser keeps a signed, long-lived `wm_device` cookie holding a random
    device id; only a hash of that id is stored here. A sign-in from a
    device not listed for the account emails a "new device" alert."""

    __tablename__ = "user_devices"
    __table_args__ = (UniqueConstraint("user_id", "device_hash", name="uq_user_device"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    device_hash: Mapped[str] = mapped_column(String(64))
    # "Chrome on Windows" -- a summary, never the full user-agent string.
    label: Mapped[str] = mapped_column(String(120), default="")
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
