"""AI-generated readiness assessment for a job (Premium Career).

When a job is published, an assessment is generated from its title,
description and required skills: a short skills test (multiple choice with
explanations), interview questions with what a strong answer covers, and
preparation tips. Learners take the test on the job's readiness page; the
verdict combines their skill match with their test score.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class JobAssessment(Base):
    __tablename__ = "job_assessments"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    job_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("job_opportunities.id", ondelete="CASCADE"), unique=True, index=True
    )
    # pending | ready | failed
    status: Mapped[str] = mapped_column(String(16), default="pending")
    # [{"skill", "prompt", "options": [..], "correct": int, "explanation"}]
    questions: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # [{"skill", "question", "good_answer"}]
    interview_questions: Mapped[list[dict]] = mapped_column(JSON, default=list)
    prep_tips: Mapped[list[str]] = mapped_column(JSON, default=list)
    generated_by: Mapped[str | None] = mapped_column(String(200), nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class JobAssessmentAttempt(Base):
    __tablename__ = "job_assessment_attempts"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_opportunities.id", ondelete="CASCADE"), index=True)
    answers: Mapped[list[int | None]] = mapped_column(JSON, default=list)
    score: Mapped[int] = mapped_column(Integer)
    total: Mapped[int] = mapped_column(Integer)
    percent: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
