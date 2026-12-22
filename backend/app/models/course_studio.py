"""AI course studio (Phase 8, docs/course-studio.md).

- CourseStudioSettings: one row (id 1): on/off, which AI connection and
  deployments, spend stops, prices, branding, style notes, render settings.
- CourseGenJob: one "New course with AI" run: topic → outline → approved →
  items built one step at a time by the worker (services/course_studio/worker).
  Also "section" jobs (Add section with AI) and one "editor" job per course
  holding actions started in the course editor (Phase 8b).
- CourseGenItem: one lesson or lab of an approved outline (or one existing
  lesson an editor action works on), its AI outputs,
  where it was written (lesson_id / quiz_id) and its video render state.
- VideoPipelineLesson: Phase 8d, a lesson the external video pipeline
  claimed or attached a video to (docs/course-studio.md "Video pipeline").
- AIUsageLog: every AI call the studio makes, with tokens and cost in rupees,
  so the spend stops can be checked before each call.
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

JOB_KINDS = ("course", "section", "editor")
ITEM_MODES = ("create", "fill", "video", "improve")
JOB_STATUSES = ("outlining", "outline_ready", "building", "paused", "done", "failed", "cancelled")
ITEM_STATUSES = ("queued", "running", "done", "failed")
RENDER_STATUSES = ("none", "queued", "rendering", "done", "failed")

DEFAULT_MAIN_MODEL = "gpt-5-5"
DEFAULT_LIGHT_MODEL = "gpt-4.1-mini"
# USD per 1M tokens (Azure OpenAI list prices the owner budgets with).
DEFAULT_PRICES = {
    "gpt-5-5": {"in": 5.0, "cached_in": 0.5, "out": 30.0},
    "gpt-4.1-mini": {"in": 0.4, "cached_in": 0.1, "out": 1.6},
}
DEFAULT_BRAND = "WebMagic Informatica"
DEFAULT_RENDER_REPO = "webmagicinformatica/wm-course-renderer"
DEFAULT_RENDER_WORKFLOW = "render.yml"


def _now() -> datetime:
    return datetime.now(timezone.utc)


class CourseStudioSettings(Base):
    __tablename__ = "course_studio_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    enabled: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    # Null = the connection marked active in Admin > AI Models.
    provider_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("ai_providers.id", ondelete="SET NULL"), nullable=True
    )
    main_model: Mapped[str] = mapped_column(String(200), default=DEFAULT_MAIN_MODEL, server_default=DEFAULT_MAIN_MODEL)
    light_model: Mapped[str] = mapped_column(String(200), default=DEFAULT_LIGHT_MODEL, server_default=DEFAULT_LIGHT_MODEL)
    period_cap_inr: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("5000"), server_default="5000")
    daily_cap_inr: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("1500"), server_default="1500")
    # The Azure credit renews on this day of the month (IST).
    billing_day: Mapped[int] = mapped_column(Integer, default=10, server_default="10")
    usd_inr: Mapped[Decimal] = mapped_column(Numeric(10, 4), default=Decimal("90"), server_default="90")
    prices: Mapped[dict] = mapped_column(JSON, default=lambda: dict(DEFAULT_PRICES))
    brand_name: Mapped[str] = mapped_column(String(200), default=DEFAULT_BRAND, server_default=DEFAULT_BRAND)
    style_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    render_repo: Mapped[str] = mapped_column(String(200), default=DEFAULT_RENDER_REPO, server_default=DEFAULT_RENDER_REPO)
    render_workflow: Mapped[str] = mapped_column(
        String(200), default=DEFAULT_RENDER_WORKFLOW, server_default=DEFAULT_RENDER_WORKFLOW
    )
    encrypted_github_token: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    encrypted_render_secret: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    render_enabled: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    # Phase 8d video pipeline: sha256 hex of the X-Pipeline-Token (the token
    # itself is shown once and never stored), its last 4 characters for the
    # settings page, and the courses whose lessons get videos first.
    pipeline_token_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    pipeline_token_hint: Mapped[str | None] = mapped_column(String(8), nullable=True)
    pipeline_course_ids: Mapped[list[str]] = mapped_column(JSON, default=list, server_default="[]")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class CourseGenJob(Base):
    __tablename__ = "course_gen_jobs"
    __table_args__ = (
        Index("ix_course_gen_jobs_status_created", "status", "created_at"),
        Index("ix_course_gen_jobs_course_kind", "course_id", "kind"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # "course" (from a topic), "section" (Add section with AI to an existing
    # course) or "editor" (one per course: actions started in the editor).
    kind: Mapped[str] = mapped_column(String(10), default="course", server_default="course")
    # Section jobs: the section, created when its first lesson is written.
    section_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("sections.id", ondelete="SET NULL"), nullable=True
    )
    # Section jobs: whether the outline should include a hands-on lab.
    include_lab: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    topic: Mapped[str] = mapped_column(String(200))
    audience: Mapped[str | None] = mapped_column(String(500), nullable=True)
    level: Mapped[str | None] = mapped_column(String(20), nullable=True)
    target_lessons: Mapped[int] = mapped_column(Integer, default=12, server_default="12")
    target_minutes: Mapped[int] = mapped_column(Integer, default=8, server_default="8")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="outlining", server_default="outlining")
    outline: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    # Admin feedback for the next outline attempt (regenerate-outline).
    outline_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    # Set at creation to append to an existing course, or on approve.
    course_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("courses.id", ondelete="SET NULL"), nullable=True, index=True
    )
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    pause_reason: Mapped[str | None] = mapped_column(String(300), nullable=True)
    # "limit" (spend stop; resumes by itself when there is room again) or
    # "admin" (paused by hand; only Resume restarts it).
    pause_kind: Mapped[str | None] = mapped_column(String(10), nullable=True)
    # The status to go back to on resume ("outlining" or "building").
    resume_status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    cost_inr: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0"), server_default="0")
    input_tokens: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    cached_tokens: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    output_tokens: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    # Phase 8c "Create missing course": the path or certification the new
    # course joins on approve, {kind, target_id, stage, proposal_id, ...}.
    link: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class CourseGenItem(Base):
    __tablename__ = "course_gen_items"
    __table_args__ = (
        Index("ix_course_gen_items_job_order", "job_id", "section_index", "position"),
        Index("ix_course_gen_items_lesson", "lesson_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    job_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("course_gen_jobs.id", ondelete="CASCADE"))
    section_index: Mapped[int] = mapped_column(Integer)
    position: Mapped[int] = mapped_column(Integer)
    kind: Mapped[str] = mapped_column(String(10))  # "lesson" | "lab"
    # "create" (placeholder lesson), "fill" (existing lesson, full write),
    # "video" (lesson text -> script -> render) or "improve" (proposal only).
    mode: Mapped[str] = mapped_column(String(10), default="create", server_default="create")
    title: Mapped[str] = mapped_column(String(255))
    goals: Mapped[list[str]] = mapped_column(JSON, default=list)
    minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    step: Mapped[str] = mapped_column(String(20))  # next step to run; "done" when finished
    status: Mapped[str] = mapped_column(String(10), default="queued", server_default="queued")
    attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Admin feedback for a regenerate, added to every prompt of the rerun.
    feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    script: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    scene_plan: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    body_md: Mapped[str | None] = mapped_column(Text, nullable=True)
    quiz: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    lab_md: Mapped[str | None] = mapped_column(Text, nullable=True)
    review_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Improve: the suggested lesson text (Markdown), kept until the admin
    # keeps or discards it.
    proposal_md: Mapped[str | None] = mapped_column(Text, nullable=True)
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("lessons.id", ondelete="SET NULL"), nullable=True)
    quiz_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("quizzes.id", ondelete="SET NULL"), nullable=True)
    render_status: Mapped[str] = mapped_column(String(10), default="none", server_default="none")
    render_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True, unique=True)
    render_run_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    render_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    video_blob: Mapped[str | None] = mapped_column(String(500), nullable=True)
    captions_blob: Mapped[str | None] = mapped_column(String(500), nullable=True)
    video_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    render_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    youtube_video_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    cost_inr: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0"), server_default="0")
    input_tokens: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    cached_tokens: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    output_tokens: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class AIUsageLog(Base):
    __tablename__ = "ai_usage_log"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)
    purpose: Mapped[str] = mapped_column(String(40))
    model: Mapped[str] = mapped_column(String(200))
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cached_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cost_inr: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("0"))
    job_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("course_gen_jobs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    item_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("course_gen_items.id", ondelete="SET NULL"), nullable=True
    )


PIPELINE_STATUSES = ("claimed", "blob", "youtube", "released")


class VideoPipelineLesson(Base):
    """Phase 8d: one lesson the external video pipeline claimed (or attached a
    video to). A claim holds the lesson for 7 days; upload_id names the
    latest Blob upload (video-pipeline/{lesson_id}/{upload_id}.mp4/.vtt)."""

    __tablename__ = "video_pipeline_lessons"
    __table_args__ = (Index("ix_video_pipeline_lessons_status", "status"),)

    lesson_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), primary_key=True)
    claimed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    status: Mapped[str] = mapped_column(String(10), default="claimed", server_default="claimed")
    upload_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    youtube_id: Mapped[str | None] = mapped_column(String(11), nullable=True)
    attached_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # P10-41: until when the pipeline may replace this lesson's attached video (set by rerender_video_lessons,
    # cleared by the next attach).
    rerender_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
