import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.learning_path import LearningPath
    from app.models.user import User


class MilestoneTriggerType(str, enum.Enum):
    """What a student must do to auto-earn a Milestone. COURSES_COMPLETED and
    CERTIFICATES_EARNED compare a lifetime count against `threshold`.
    LEARNING_PATH_COMPLETED checks a specific path (or, if
    `learning_path_id` is null, any path) is 100% complete -- see
    app/services/milestone.py."""

    COURSES_COMPLETED = "COURSES_COMPLETED"
    CERTIFICATES_EARNED = "CERTIFICATES_EARNED"
    LEARNING_PATH_COMPLETED = "LEARNING_PATH_COMPLETED"


class MilestoneAwardStatus(str, enum.Enum):
    AWARDED = "AWARDED"
    REVOKED = "REVOKED"


class Milestone(Base):
    """Admin-defined progress-tier badge (e.g. "Complete 5 courses"). Awarded
    automatically by app/services/milestone.py's check-and-award hook, or
    manually by an admin (admin_award_milestone), mirroring Certificate's
    lazy-issuance-plus-manual-override shape."""

    __tablename__ = "milestones"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    icon_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    points: Mapped[int] = mapped_column(Integer, default=0)
    trigger_type: Mapped[MilestoneTriggerType] = mapped_column(
        Enum(MilestoneTriggerType, name="milestone_trigger_type")
    )
    # COURSES_COMPLETED / CERTIFICATES_EARNED only.
    threshold: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # LEARNING_PATH_COMPLETED only; null means "any learning path".
    learning_path_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("learning_paths.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    learning_path: Mapped["LearningPath | None"] = relationship()


class MilestoneAward(Base):
    """One row per (user, milestone) they've earned -- existence = earned,
    same existence-of-row convention as LessonProgress. Revoking flips
    `status` instead of deleting so a lazy re-check doesn't immediately
    re-award it (see Certificate's docstring for the same rationale)."""

    __tablename__ = "milestone_awards"
    __table_args__ = (
        UniqueConstraint("user_id", "milestone_id", name="uq_milestone_award_user_milestone"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    milestone_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("milestones.id"))
    status: Mapped[MilestoneAwardStatus] = mapped_column(
        Enum(MilestoneAwardStatus, name="milestone_award_status"), default=MilestoneAwardStatus.AWARDED
    )
    # Snapshot of Milestone.points at award time, so a later admin edit to
    # the definition's point value doesn't retroactively change what an
    # already-earned award represents (same rationale as Certificate's
    # recipient_name/title snapshot).
    points_awarded: Mapped[int] = mapped_column(Integer)
    awarded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship()
    milestone: Mapped["Milestone"] = relationship()
