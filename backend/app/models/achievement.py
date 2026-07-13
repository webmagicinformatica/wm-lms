import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Quiz
    from app.models.user import User


class AchievementTriggerType(str, enum.Enum):
    """What a student must do to auto-earn an Achievement. QUIZ_PERFECT_SCORE
    checks a specific quiz (or, if `quiz_id` is null, any quiz) for a
    non-practice attempt with score == total. QUIZZES_PASSED_COUNT compares
    a lifetime distinct-passed-quiz count against `threshold`. ADMIN_MANUAL
    is never auto-checked -- it exists purely for admin_award_achievement
    overrides (see app/services/achievement.py)."""

    QUIZ_PERFECT_SCORE = "QUIZ_PERFECT_SCORE"
    QUIZZES_PASSED_COUNT = "QUIZZES_PASSED_COUNT"
    ADMIN_MANUAL = "ADMIN_MANUAL"


class AchievementAwardStatus(str, enum.Enum):
    AWARDED = "AWARDED"
    REVOKED = "REVOKED"


class Achievement(Base):
    """Admin-defined skill/quality badge (e.g. "Perfect quiz score"). Same
    award lifecycle shape as Milestone -- see that model's docstring."""

    __tablename__ = "achievements"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    icon_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    points: Mapped[int] = mapped_column(Integer, default=0)
    trigger_type: Mapped[AchievementTriggerType] = mapped_column(
        Enum(AchievementTriggerType, name="achievement_trigger_type")
    )
    # QUIZ_PERFECT_SCORE only; null means "any quiz".
    quiz_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("quizzes.id"), nullable=True)
    # QUIZZES_PASSED_COUNT only.
    threshold: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    quiz: Mapped["Quiz | None"] = relationship()


class AchievementAward(Base):
    """One row per (user, achievement) they've earned -- see MilestoneAward's
    docstring for the existence/revoke conventions this mirrors."""

    __tablename__ = "achievement_awards"
    __table_args__ = (
        UniqueConstraint("user_id", "achievement_id", name="uq_achievement_award_user_achievement"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    achievement_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("achievements.id"))
    status: Mapped[AchievementAwardStatus] = mapped_column(
        Enum(AchievementAwardStatus, name="achievement_award_status"),
        default=AchievementAwardStatus.AWARDED,
    )
    points_awarded: Mapped[int] = mapped_column(Integer)
    awarded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship()
    achievement: Mapped["Achievement"] = relationship()
