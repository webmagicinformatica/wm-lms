import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Index, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.achievement import AchievementAward
    from app.models.milestone import MilestoneAward
    from app.models.user import User


class PointsLedgerSourceType(str, enum.Enum):
    MILESTONE = "MILESTONE"
    ACHIEVEMENT = "ACHIEVEMENT"


class PointsLedgerEntry(Base):
    """Append-only. One row per points delta: a positive row when a
    Milestone/Achievement is earned or reinstated, a negative compensating
    row when its award is revoked (see app/services/points_ledger.py).
    Never mutated or deleted, so a leaderboard window filtered by
    `earned_at` (this month vs all-time -- see app/services/leaderboard.py)
    always reflects the true point total at any point in time without
    rewriting history. Exactly one of milestone_award_id/achievement_award_id
    is set, same XOR convention as Certificate.course_id/classroom_id."""

    __tablename__ = "points_ledger_entries"
    __table_args__ = (Index("ix_points_ledger_user_earned", "user_id", "earned_at"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    points: Mapped[int] = mapped_column(Integer)
    source_type: Mapped[PointsLedgerSourceType] = mapped_column(
        Enum(PointsLedgerSourceType, name="points_ledger_source_type")
    )
    milestone_award_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("milestone_awards.id"), nullable=True
    )
    achievement_award_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("achievement_awards.id"), nullable=True
    )
    earned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship()
    milestone_award: Mapped["MilestoneAward | None"] = relationship()
    achievement_award: Mapped["AchievementAward | None"] = relationship()
