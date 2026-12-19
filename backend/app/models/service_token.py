import uuid
from datetime import UTC, datetime

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ServiceToken(Base):
    """A machine token for one job ("scope"), used by an outside system that has no user login (P10-11).

    Only the sha256 of the token is stored, never the token. There is at most one token per scope (the scope
    is unique): generating a new one replaces the row, so the old token stops working straight away, and
    revoking deletes it. Scope "content" is the wm-content repository loading courses through
    /api/content-library; the video pipeline token may move here later as its own scope.
    """

    __tablename__ = "service_tokens"
    __table_args__ = (
        UniqueConstraint("scope", name="uq_service_tokens_scope"),
        UniqueConstraint("token_hash", name="uq_service_tokens_token_hash"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    scope: Mapped[str] = mapped_column(String(32))
    token_hash: Mapped[str] = mapped_column(String(64))
    hint: Mapped[str] = mapped_column(String(8))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(UTC))
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
