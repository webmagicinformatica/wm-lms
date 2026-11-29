"""A learner explicitly started a learning path / career track (both are
LearningPath rows) or a certification track. Only started tracks count as
"yours" on My Learning > Paths & tracks and the dashboard; tracks a learner
merely shares courses with are shown separately as suggestions."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

TRACK_KINDS = ("learning_path", "certification")


class TrackEnrollment(Base):
    __tablename__ = "track_enrollments"
    __table_args__ = (UniqueConstraint("user_id", "kind", "track_id", name="uq_track_enrollment"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(20))  # learning_path (incl. career tracks) | certification
    track_id: Mapped[uuid.UUID] = mapped_column(index=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
