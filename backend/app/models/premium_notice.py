"""The Premium notifications send ledger (app/services/premium_notifications.py).

One row per message sent (or queued) to one learner: what kind it was, which
thing it was about (`ref`: an order, a pass, a job, an application, a
course, an expiry stage), when, and on which channel. The unique key
(user, kind, ref, channel) is what makes every message go out at most once;
the rows sent by email on one India day enforce "one Premium email a day".

A row with sent_at NULL is queued: a job-match alert held back by quiet
hours (21:00-08:00 IST) or by that day's email already being used. The
hourly run delivers it later, or drops it after a few days.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class PremiumNotice(Base):
    __tablename__ = "premium_notices"
    __table_args__ = (
        UniqueConstraint("user_id", "kind", "ref", "channel", name="uq_premium_notice"),
        Index("ix_premium_notices_user_sent", "user_id", "sent_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    # welcome, renewed, nudge_setup, nudge_cv, nudge_interview, job_match,
    # application_followup, course_skills, expiring, expired
    kind: Mapped[str] = mapped_column(String(32))
    ref: Mapped[str] = mapped_column(String(120))
    channel: Mapped[str] = mapped_column(String(8))  # email | push
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
