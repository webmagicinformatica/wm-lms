import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class LabChecklist(Base):
    """A learner's ticks on a lab page (LU-02): which steps and clean-up items they've ticked.

    Keys come from the lab page's guide reader (`frontend/src/lib/lab-guide.ts`): `s-<step title>` for steps,
    `c-<item text>` for clean-up items, so rewording one step only clears that tick. Ticks are not progress:
    only a LabProgress row (Mark lab done) counts toward the course. One row per (user, lab), like LabProgress."""

    __tablename__ = "lab_checklists"
    __table_args__ = (UniqueConstraint("user_id", "lab_id", name="uq_lab_checklists_user_lab"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    lab_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("labs.id", ondelete="CASCADE"), index=True)
    steps: Mapped[list[str]] = mapped_column(JSON, default=list)
    cleanup: Mapped[list[str]] = mapped_column(JSON, default=list)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc)
    )
