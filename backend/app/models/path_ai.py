"""AI for learning paths and certification tracks (Phase 8c,
docs/course-studio.md "Paths and certifications (8c)").

AIPathProposal: one "Start with AI" / "Improve with AI" / "Map with AI" run.
The studio worker writes the proposal JSON; nothing touches the path or
certification until the admin applies it.
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import JSON, DateTime, ForeignKey, Index, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

PROPOSAL_KINDS = ("path", "certification")
PROPOSAL_ACTIONS = ("build", "improve", "domains")
PROPOSAL_STATUSES = ("queued", "running", "ready", "failed", "applied", "discarded")


def _now() -> datetime:
    return datetime.now(timezone.utc)


class AIPathProposal(Base):
    __tablename__ = "ai_path_proposals"
    __table_args__ = (Index("ix_ai_path_proposals_status_created", "status", "created_at"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    kind: Mapped[str] = mapped_column(String(20))  # "path" | "certification"
    action: Mapped[str] = mapped_column(String(20))  # "build" | "improve" | "domains"
    # The learning path or certification (no FK: it is one of two tables).
    # Null for a build until it is applied.
    target_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True, index=True)
    goal: Mapped[str | None] = mapped_column(String(300), nullable=True)
    audience: Mapped[str | None] = mapped_column(String(500), nullable=True)
    level: Mapped[str | None] = mapped_column(String(20), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="queued", server_default="queued")
    # Failure reason; while queued, why it is waiting (a spend stop).
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    proposal: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    cost_inr: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0"), server_default="0")
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
