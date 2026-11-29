"""Premium Career tools around applying for a job (app/services/career_tools.py).

- JobApplyKit: a learner's latest ATS check of their CV against one job and
  their AI cover letter for it (kept so reopening the page costs no AI call).
- JobApplication: the application tracker, Saved -> Applied -> Interview ->
  Offer / Rejected, with notes. Saving a job adds it as Saved.
- JobAlertPref: weekly "new jobs matching you" email on/off per learner.
- MockInterview: an AI mock interview for one role: questions asked one at a
  time, each answer scored with feedback, then an overall summary.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

APPLICATION_STATUSES = ("SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED")


def _now() -> datetime:
    return datetime.now(timezone.utc)


class JobApplyKit(Base):
    __tablename__ = "job_apply_kits"
    __table_args__ = (UniqueConstraint("user_id", "job_id", name="uq_apply_kit_user_job"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_opportunities.id", ondelete="CASCADE"), index=True)
    # {"score", "verdict", "matched_keywords", "missing_keywords", "formatting_issues", "suggestions"}
    ats: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    ats_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cover_letter: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_tone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    cover_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class JobApplication(Base):
    __tablename__ = "job_applications"
    __table_args__ = (UniqueConstraint("user_id", "job_id", name="uq_job_application_user_job"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_opportunities.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(16), default="SAVED")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    applied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class JobAlertPref(Base):
    __tablename__ = "job_alert_prefs"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    last_sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class MockInterview(Base):
    __tablename__ = "mock_interviews"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("job_opportunities.id", ondelete="SET NULL"), nullable=True, index=True
    )
    role_title: Mapped[str] = mapped_column(String(255))
    # [{"skill", "question", "good_answer"}]
    questions: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # [{"answer", "score" (0-10), "feedback", "strong_answer"}], one per answered question
    answers: Mapped[list[dict]] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(16), default="in_progress")  # in_progress | completed
    overall_score: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 0-100
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    strengths: Mapped[list[str]] = mapped_column(JSON, default=list)
    improvements: Mapped[list[str]] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
