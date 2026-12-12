"""AI course studio (Phase 8): settings, generation jobs and items, AI usage log

Revision ID: d9e3b7a1c5f2
Revises: c4e8a2d6f0b3
Create Date: 2026-12-12
"""

import json

import sqlalchemy as sa
from alembic import op

revision = "d9e3b7a1c5f2"
down_revision = "c4e8a2d6f0b3"
branch_labels = None
depends_on = None

DEFAULT_PRICES = {
    "gpt-5-5": {"in": 5.0, "cached_in": 0.5, "out": 30.0},
    "gpt-4.1-mini": {"in": 0.4, "cached_in": 0.1, "out": 1.6},
}


def _money(scale: int = 4) -> sa.Numeric:
    return sa.Numeric(12, scale)


def _tokens(name: str) -> sa.Column:
    return sa.Column(name, sa.Integer(), nullable=False, server_default="0")


def upgrade() -> None:
    op.create_table(
        "course_studio_settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("provider_id", sa.Uuid(), sa.ForeignKey("ai_providers.id", ondelete="SET NULL"), nullable=True),
        sa.Column("main_model", sa.String(200), nullable=False, server_default="gpt-5-5"),
        sa.Column("light_model", sa.String(200), nullable=False, server_default="gpt-4.1-mini"),
        sa.Column("period_cap_inr", _money(2), nullable=False, server_default="5000"),
        sa.Column("daily_cap_inr", _money(2), nullable=False, server_default="1500"),
        sa.Column("billing_day", sa.Integer(), nullable=False, server_default="10"),
        sa.Column("usd_inr", sa.Numeric(10, 4), nullable=False, server_default="90"),
        sa.Column("prices", sa.JSON(), nullable=False, server_default=sa.text(f"'{json.dumps(DEFAULT_PRICES)}'::json")),
        sa.Column("brand_name", sa.String(200), nullable=False, server_default="WebMagic Informatica"),
        sa.Column("style_notes", sa.Text(), nullable=True),
        sa.Column("render_repo", sa.String(200), nullable=False, server_default="webmagicinformatica/wm-course-renderer"),
        sa.Column("render_workflow", sa.String(200), nullable=False, server_default="render.yml"),
        sa.Column("encrypted_github_token", sa.String(2048), nullable=True),
        sa.Column("encrypted_render_secret", sa.String(2048), nullable=True),
        sa.Column("render_enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "course_gen_jobs",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("topic", sa.String(200), nullable=False),
        sa.Column("audience", sa.String(500), nullable=True),
        sa.Column("level", sa.String(20), nullable=True),
        sa.Column("target_lessons", sa.Integer(), nullable=False, server_default="12"),
        sa.Column("target_minutes", sa.Integer(), nullable=False, server_default="8"),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="outlining"),
        sa.Column("outline", sa.JSON(), nullable=True),
        sa.Column("outline_feedback", sa.Text(), nullable=True),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("course_id", sa.Uuid(), sa.ForeignKey("courses.id", ondelete="SET NULL"), nullable=True),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("error", sa.Text(), nullable=True),
        sa.Column("pause_reason", sa.String(300), nullable=True),
        sa.Column("pause_kind", sa.String(10), nullable=True),
        sa.Column("resume_status", sa.String(20), nullable=True),
        sa.Column("cost_inr", _money(), nullable=False, server_default="0"),
        _tokens("input_tokens"),
        _tokens("cached_tokens"),
        _tokens("output_tokens"),
        sa.Column("created_by", sa.Uuid(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_course_gen_jobs_status_created", "course_gen_jobs", ["status", "created_at"])
    op.create_index("ix_course_gen_jobs_course_id", "course_gen_jobs", ["course_id"])

    op.create_table(
        "course_gen_items",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("course_gen_jobs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("section_index", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("kind", sa.String(10), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("goals", sa.JSON(), nullable=False, server_default=sa.text("'[]'::json")),
        sa.Column("minutes", sa.Integer(), nullable=True),
        sa.Column("step", sa.String(20), nullable=False),
        sa.Column("status", sa.String(10), nullable=False, server_default="queued"),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("error", sa.Text(), nullable=True),
        sa.Column("feedback", sa.Text(), nullable=True),
        sa.Column("script", sa.JSON(), nullable=True),
        sa.Column("scene_plan", sa.JSON(), nullable=True),
        sa.Column("body_md", sa.Text(), nullable=True),
        sa.Column("quiz", sa.JSON(), nullable=True),
        sa.Column("lab_md", sa.Text(), nullable=True),
        sa.Column("review_notes", sa.Text(), nullable=True),
        sa.Column("lesson_id", sa.Uuid(), sa.ForeignKey("lessons.id", ondelete="SET NULL"), nullable=True),
        sa.Column("quiz_id", sa.Uuid(), sa.ForeignKey("quizzes.id", ondelete="SET NULL"), nullable=True),
        sa.Column("render_status", sa.String(10), nullable=False, server_default="none"),
        sa.Column("render_id", sa.Uuid(), nullable=True, unique=True),
        sa.Column("render_run_url", sa.String(500), nullable=True),
        sa.Column("render_started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("video_blob", sa.String(500), nullable=True),
        sa.Column("captions_blob", sa.String(500), nullable=True),
        sa.Column("video_seconds", sa.Integer(), nullable=True),
        sa.Column("render_error", sa.Text(), nullable=True),
        sa.Column("youtube_video_id", sa.String(32), nullable=True),
        sa.Column("cost_inr", _money(), nullable=False, server_default="0"),
        _tokens("input_tokens"),
        _tokens("cached_tokens"),
        _tokens("output_tokens"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_course_gen_items_job_order", "course_gen_items", ["job_id", "section_index", "position"])

    op.create_table(
        "ai_usage_log",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("purpose", sa.String(40), nullable=False),
        sa.Column("model", sa.String(200), nullable=False),
        _tokens("input_tokens"),
        _tokens("cached_tokens"),
        _tokens("output_tokens"),
        sa.Column("cost_inr", _money(), nullable=False, server_default="0"),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("course_gen_jobs.id", ondelete="SET NULL"), nullable=True),
        sa.Column("item_id", sa.Uuid(), sa.ForeignKey("course_gen_items.id", ondelete="SET NULL"), nullable=True),
    )
    op.create_index("ix_ai_usage_log_created_at", "ai_usage_log", ["created_at"])
    op.create_index("ix_ai_usage_log_job_id", "ai_usage_log", ["job_id"])


def downgrade() -> None:
    op.drop_index("ix_ai_usage_log_job_id", table_name="ai_usage_log")
    op.drop_index("ix_ai_usage_log_created_at", table_name="ai_usage_log")
    op.drop_table("ai_usage_log")
    op.drop_index("ix_course_gen_items_job_order", table_name="course_gen_items")
    op.drop_table("course_gen_items")
    op.drop_index("ix_course_gen_jobs_course_id", table_name="course_gen_jobs")
    op.drop_index("ix_course_gen_jobs_status_created", table_name="course_gen_jobs")
    op.drop_table("course_gen_jobs")
    op.drop_table("course_studio_settings")
