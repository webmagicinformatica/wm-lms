"""Jobs read from companies' own public job boards (app/services/job_feed.py).

- JobSource: one company and the job board it uses (Greenhouse, Lever, Ashby,
  SmartRecruiters or Workable) with its board name ("token").
- JobCandidate: one open role found on a source. The daily fetch keeps only
  Cloud/DevOps/AI/Python-type titles in India or remote, drops duplicates,
  marks roles that disappear from the board as closed, and the AI reviews the
  rest. Relevant ones wait in the admin approval queue; approving one creates
  a published JobOpportunity whose "Apply" goes to the company's own page.
- JobFeedSettings: one row: on/off, title keywords, locations, last run.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

ATS_KINDS = ("greenhouse", "lever", "ashby", "smartrecruiters", "workable")

# Candidate statuses
#   pending    AI says relevant; waiting for the admin
#   approved   published as a JobOpportunity (job_id)
#   rejected   admin said no
#   filtered   AI says not relevant / not open to India (kept for audit)
#   duplicate  same company + title + location as another role
#   closed     no longer on the company's board (its job is unpublished)
#   review     waiting for the AI (no AI model, AI error, or over the daily cap)
CANDIDATE_STATUSES = ("pending", "approved", "rejected", "filtered", "duplicate", "closed", "review")


def _now() -> datetime:
    return datetime.now(timezone.utc)


class JobSource(Base):
    __tablename__ = "job_sources"
    __table_args__ = (UniqueConstraint("ats", "board_token", name="uq_job_source_board"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    company_name: Mapped[str] = mapped_column(String(255))
    ats: Mapped[str] = mapped_column(String(32))
    board_token: Mapped[str] = mapped_column(String(255))
    logo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_fetched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_total: Mapped[int] = mapped_column(Integer, default=0)  # roles on the board
    last_matched: Mapped[int] = mapped_column(Integer, default=0)  # passed title + location filter
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class JobCandidate(Base):
    __tablename__ = "job_candidates"
    __table_args__ = (UniqueConstraint("source_id", "external_id", name="uq_job_candidate_source_ext"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    source_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_sources.id", ondelete="CASCADE"), index=True)
    external_id: Mapped[str] = mapped_column(String(255))
    title: Mapped[str] = mapped_column(String(255))
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_remote: Mapped[bool] = mapped_column(Boolean, default=False)
    department: Mapped[str | None] = mapped_column(String(255), nullable=True)
    employment_hint: Mapped[str | None] = mapped_column(String(64), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)  # sanitised HTML
    apply_url: Mapped[str] = mapped_column(String(1024))
    posted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    dedupe_key: Mapped[str] = mapped_column(String(600), index=True)
    status: Mapped[str] = mapped_column(String(16), default="review", index=True)
    # AI review
    ai_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_skills: Mapped[list[str]] = mapped_column(JSON, default=list)
    ai_experience_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ai_experience_max: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ai_employment_type: Mapped[str | None] = mapped_column(String(32), nullable=True)
    ai_work_mode: Mapped[str | None] = mapped_column(String(32), nullable=True)
    ai_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Lifecycle
    job_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("job_opportunities.id", ondelete="SET NULL"), nullable=True, index=True
    )
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    source: Mapped[JobSource] = relationship()


class JobFeedSettings(Base):
    __tablename__ = "job_feed_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    # One per line; a title must contain one of these (case-insensitive, whole words).
    title_keywords: Mapped[str] = mapped_column(Text, default="")
    # One per line; a location must contain one of these, or the role must be remote.
    locations: Mapped[str] = mapped_column(Text, default="")
    include_remote: Mapped[bool] = mapped_column(Boolean, default=True)
    ai_daily_cap: Mapped[int] = mapped_column(Integer, default=80)  # AI reviews per day, protects the AI budget
    last_run_on: Mapped[str | None] = mapped_column(String(10), nullable=True)  # IST date, YYYY-MM-DD
    last_run_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_run_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # ISO week ("2026-W48") the weekly job-alert email last went out (app/services/career_tools.py).
    alerts_last_week: Mapped[str | None] = mapped_column(String(10), nullable=True)
