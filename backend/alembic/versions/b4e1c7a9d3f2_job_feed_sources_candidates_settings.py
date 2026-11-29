"""Jobs feed from company career pages: sources, candidates, settings

Starter companies are added by the backend on first use of the admin page
(app.services.job_feed.seed_starter_sources), not here.

Revision ID: b4e1c7a9d3f2
Revises: a2b8d4f6c1e3
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "b4e1c7a9d3f2"
down_revision = "a2b8d4f6c1e3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "job_sources",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("company_name", sa.String(255), nullable=False),
        sa.Column("ats", sa.String(32), nullable=False),
        sa.Column("board_token", sa.String(255), nullable=False),
        sa.Column("logo_url", sa.String(1024), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("last_fetched_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_error", sa.Text(), nullable=True),
        sa.Column("last_total", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("last_matched", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("ats", "board_token", name="uq_job_source_board"),
    )
    op.create_table(
        "job_candidates",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("source_id", sa.Uuid(), sa.ForeignKey("job_sources.id", ondelete="CASCADE"), nullable=False),
        sa.Column("external_id", sa.String(255), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("location", sa.String(255), nullable=True),
        sa.Column("is_remote", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("department", sa.String(255), nullable=True),
        sa.Column("employment_hint", sa.String(64), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("apply_url", sa.String(1024), nullable=False),
        sa.Column("posted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("dedupe_key", sa.String(600), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="review"),
        sa.Column("ai_score", sa.Integer(), nullable=True),
        sa.Column("ai_summary", sa.Text(), nullable=True),
        sa.Column("ai_reason", sa.Text(), nullable=True),
        sa.Column("ai_skills", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("ai_experience_min", sa.Integer(), nullable=True),
        sa.Column("ai_experience_max", sa.Integer(), nullable=True),
        sa.Column("ai_employment_type", sa.String(32), nullable=True),
        sa.Column("ai_work_mode", sa.String(32), nullable=True),
        sa.Column("ai_error", sa.Text(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("job_opportunities.id", ondelete="SET NULL"), nullable=True),
        sa.Column("first_seen_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("closed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("source_id", "external_id", name="uq_job_candidate_source_ext"),
    )
    op.create_index("ix_job_candidates_source_id", "job_candidates", ["source_id"])
    op.create_index("ix_job_candidates_dedupe_key", "job_candidates", ["dedupe_key"])
    op.create_index("ix_job_candidates_status", "job_candidates", ["status"])
    op.create_index("ix_job_candidates_job_id", "job_candidates", ["job_id"])
    op.create_table(
        "job_feed_settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("title_keywords", sa.Text(), nullable=False, server_default=""),
        sa.Column("locations", sa.Text(), nullable=False, server_default=""),
        sa.Column("include_remote", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("ai_daily_cap", sa.Integer(), nullable=False, server_default="80"),
        sa.Column("last_run_on", sa.String(10), nullable=True),
        sa.Column("last_run_summary", sa.Text(), nullable=True),
        sa.Column("last_run_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_table("job_feed_settings")
    op.drop_index("ix_job_candidates_job_id", "job_candidates")
    op.drop_index("ix_job_candidates_status", "job_candidates")
    op.drop_index("ix_job_candidates_dedupe_key", "job_candidates")
    op.drop_index("ix_job_candidates_source_id", "job_candidates")
    op.drop_table("job_candidates")
    op.drop_table("job_sources")
