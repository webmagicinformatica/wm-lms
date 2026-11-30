import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class PremiumClick(Base):
    """One click on a Get Premium / Upgrade link or the /premium page button
    (P6-03), from the first-party beacon (frontend PremiumClickBeacon ->
    /api/premium-click -> POST /api/public/premium-click).

    `source` is the link's from= tag, normalised (services/premium_funnel.py).
    Signed-in visitors are stored by user id; anyone else by `anon_hash`, a
    one-way hash of a random first-party cookie id and the server secret --
    no IP, no user agent, nothing that identifies a person."""

    __tablename__ = "premium_clicks"
    __table_args__ = (Index("ix_premium_clicks_created", "created_at"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    source: Mapped[str] = mapped_column(String(48))
    path: Mapped[str] = mapped_column(String(200), default="/")
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    anon_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
