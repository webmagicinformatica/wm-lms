"""AI for learning paths and certification tracks (Phase 8c): proposals table, course_gen_jobs.link

Revision ID: f3c9e5a7b2d4
Revises: e2b8d4f6a1c3
Create Date: 2026-12-13
"""

import sqlalchemy as sa
from alembic import op

revision = "f3c9e5a7b2d4"
down_revision = "e2b8d4f6a1c3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "ai_path_proposals",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("target_id", sa.Uuid(), nullable=True),
        sa.Column("goal", sa.String(300), nullable=True),
        sa.Column("audience", sa.String(500), nullable=True),
        sa.Column("level", sa.String(20), nullable=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="queued"),
        sa.Column("error", sa.Text(), nullable=True),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("proposal", sa.JSON(), nullable=True),
        sa.Column("cost_inr", sa.Numeric(12, 4), nullable=False, server_default="0"),
        sa.Column("created_by", sa.Uuid(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_ai_path_proposals_target_id", "ai_path_proposals", ["target_id"])
    op.create_index("ix_ai_path_proposals_status_created", "ai_path_proposals", ["status", "created_at"])
    op.add_column("course_gen_jobs", sa.Column("link", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("course_gen_jobs", "link")
    op.drop_index("ix_ai_path_proposals_status_created", table_name="ai_path_proposals")
    op.drop_index("ix_ai_path_proposals_target_id", table_name="ai_path_proposals")
    op.drop_table("ai_path_proposals")
