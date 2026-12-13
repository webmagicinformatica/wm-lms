"""Admin > Course studio API shapes (docs/course-studio.md)."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class PriceRow(BaseModel):
    in_: float = Field(alias="in", ge=0, le=1000)
    cached_in: float = Field(ge=0, le=1000)
    out: float = Field(ge=0, le=1000)

    model_config = {"populate_by_name": True}


class StudioSettingsRead(BaseModel):
    enabled: bool
    provider_id: UUID | None
    provider_name: str | None
    main_model: str
    light_model: str
    period_cap_inr: float
    daily_cap_inr: float
    billing_day: int
    usd_inr: float
    prices: dict[str, dict[str, float]]
    brand_name: str
    style_notes: str | None
    render_repo: str
    render_workflow: str
    render_enabled: bool
    has_github_token: bool
    has_render_secret: bool
    # Phase 8d video pipeline (read-only token state; the token is never returned here).
    has_pipeline_token: bool = False
    pipeline_token_hint: str | None = None
    pipeline_course_ids: list[UUID] = []


class StudioSettingsWrite(BaseModel):
    enabled: bool
    provider_id: UUID | None = None
    main_model: str = Field(min_length=1, max_length=200)
    light_model: str = Field(min_length=1, max_length=200)
    period_cap_inr: float = Field(ge=0, le=10_000_000)
    daily_cap_inr: float = Field(ge=0, le=10_000_000)
    billing_day: int = Field(ge=1, le=28)
    usd_inr: float = Field(gt=0, le=1000)
    prices: dict[str, PriceRow]
    brand_name: str = Field(min_length=1, max_length=200)
    style_notes: str | None = Field(default=None, max_length=5000)
    render_repo: str = Field(min_length=3, max_length=200, pattern=r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
    render_workflow: str = Field(min_length=1, max_length=200, pattern=r"^[A-Za-z0-9_.-]+$")
    render_enabled: bool = False
    # Write-only. Omitted or null keeps the saved token; "" clears it.
    github_token: str | None = Field(default=None, max_length=500)
    # Video pipeline priority (course ids, first = first). Omitted or null keeps the saved list.
    pipeline_course_ids: list[UUID] | None = Field(default=None, max_length=200)

    @field_validator("main_model", "light_model", "brand_name")
    @classmethod
    def strip(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("can't be empty")
        return v


class RenderSecretOut(BaseModel):
    secret: str


class PipelineTokenOut(BaseModel):
    token: str


class UsageByModel(BaseModel):
    model: str
    calls: int
    input_tokens: int
    output_tokens: int
    cost_inr: float


class UsageRecent(BaseModel):
    created_at: datetime
    purpose: str
    model: str
    cost_inr: float
    job_id: UUID | None


class UsageOut(BaseModel):
    period_start: datetime
    period_end: datetime
    period_spent_inr: float
    period_cap_inr: float
    today_spent_inr: float
    daily_cap_inr: float
    by_model: list[UsageByModel]
    recent: list[UsageRecent]


class JobCreate(BaseModel):
    topic: str = Field(min_length=3, max_length=200)
    audience: str | None = Field(default=None, max_length=500)
    level: Literal["beginner", "intermediate", "advanced"] | None = None
    target_lessons: int = Field(default=12, ge=3, le=60)
    target_minutes: int = Field(default=8, ge=3, le=20)
    notes: str | None = Field(default=None, max_length=2000)
    course_id: UUID | None = None

    @field_validator("topic")
    @classmethod
    def topic_text(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 3:
            raise ValueError("Give a topic of at least 3 characters")
        return v


class JobListItem(BaseModel):
    id: UUID
    kind: str  # "course" | "section" | "editor"
    topic: str
    status: str
    course_id: UUID | None
    course_title: str | None
    items_total: int
    items_done: int
    items_failed: int
    cost_inr: float
    created_at: datetime
    updated_at: datetime
    pause_reason: str | None
    error: str | None


class ItemSummary(BaseModel):
    id: UUID
    section_index: int
    position: int
    kind: str
    mode: str = "create"  # "create" | "fill" | "video" | "improve"
    title: str
    step: str
    status: str
    attempts: int
    error: str | None
    lesson_id: UUID | None
    quiz_id: UUID | None
    render_status: str
    render_error: str | None
    video_seconds: int | None
    cost_inr: float
    has_script: bool
    has_lab: bool


class JobDetail(JobListItem):
    audience: str | None
    level: str | None
    target_lessons: int
    target_minutes: int
    notes: str | None
    outline: dict | None
    items: list[ItemSummary]


class ItemDetail(ItemSummary):
    goals: list[str]
    minutes: int | None
    script: dict | None
    scene_plan: dict | None
    body_md: str | None
    quiz: dict | None
    lab_md: str | None
    review_notes: str | None
    feedback: str | None
    render_id: UUID | None
    render_run_url: str | None
    created_at: datetime
    updated_at: datetime


class OutlineUpdate(BaseModel):
    outline: dict


class FeedbackIn(BaseModel):
    feedback: str | None = Field(default=None, max_length=2000)


class RenderRequest(BaseModel):
    item_ids: list[UUID] | None = None


# --- Course editor (Phase 8b) ---


class LessonAI(BaseModel):
    """The AI state of one lesson: its one item (reused for every action)."""

    item_id: UUID
    job_id: UUID
    kind: str  # "lesson" | "quiz" | "lab"
    mode: str  # "create" | "fill" | "video" | "improve"
    status: str  # item status; "stopped" = queued in a cancelled/stopped job
    paused: str | None = None  # "admin" | "limit" while the item's job is paused
    step: str
    error: str | None
    render_status: str
    render_error: str | None
    render_run_url: str | None
    video_seconds: int | None
    has_proposal: bool
    cost_inr: float
    updated_at: datetime


class CourseAIActive(BaseModel):
    items_total: int
    items_done: int
    items_failed: int
    items_running: int
    cost_inr: float
    paused_reason: str | None
    job_ids: list[UUID]


class SectionJobOut(BaseModel):
    id: UUID
    status: str
    brief: str
    outline: dict | None
    error: str | None
    cost_inr: float


class CourseAIEstimate(BaseModel):
    fill_per_lesson: float
    video_per_lesson: float
    improve_per_lesson: float


class CourseAIOut(BaseModel):
    enabled: bool
    render_enabled: bool
    lessons: dict[str, LessonAI]
    active: CourseAIActive
    section_jobs: list[SectionJobOut]
    empty_lesson_ids: list[UUID]
    estimate_inr: CourseAIEstimate


class LessonAIAction(BaseModel):
    action: Literal["write", "improve", "video"]
    feedback: str | None = Field(default=None, max_length=2000)


class ProposalOut(BaseModel):
    html: str
    current_html: str
    notes: str | None


class FillEmptyIn(BaseModel):
    limit: int = Field(default=50, ge=1, le=100)


class FillEmptyOut(BaseModel):
    queued: int
    lesson_ids: list[UUID]
    remaining: int  # empty lessons still left unqueued (over the limit or refused)


class SectionJobCreate(BaseModel):
    brief: str = Field(min_length=3, max_length=500)
    lessons: int = Field(ge=2, le=12)
    include_lab: bool = False
    minutes: int | None = Field(default=None, ge=3, le=20)

    @field_validator("brief")
    @classmethod
    def brief_text(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 3:
            raise ValueError("Give a brief of at least 3 characters")
        return v


# --- Runner (GitHub Actions) ---


class RenderUpload(BaseModel):
    video_put_url: str
    captions_put_url: str


class RenderJobOut(BaseModel):
    lesson_title: str
    course_title: str
    brand: str
    script: dict
    scene_plan: dict
    voice: str
    upload: RenderUpload


class RenderCallback(BaseModel):
    status: Literal["rendering", "done", "failed"]
    seconds: float | None = Field(default=None, ge=0, le=6 * 3600)
    error: str | None = Field(default=None, max_length=4000)
    run_url: str | None = Field(default=None, max_length=500)
