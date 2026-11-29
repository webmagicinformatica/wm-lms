"""AI course assistant: site_features.ai_assistant_enabled and a log of
questions (for the daily limit and admin review)

Revision ID: f8c4a1e7b3d5
Revises: e6a2b8d4f0c3
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "f8c4a1e7b3d5"
down_revision = "e6a2b8d4f0c3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "site_features", sa.Column("ai_assistant_enabled", sa.Boolean(), nullable=False, server_default=sa.false())
    )
    op.create_table(
        "assistant_messages",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("course_id", sa.Uuid(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("question", sa.Text(), nullable=False),
        sa.Column("answer", sa.Text(), nullable=True),
        sa.Column("sources", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("input_tokens", sa.Integer(), nullable=True),
        sa.Column("output_tokens", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_assistant_messages_user_created", "assistant_messages", ["user_id", "created_at"])


def downgrade() -> None:
    op.drop_table("assistant_messages")
    op.drop_column("site_features", "ai_assistant_enabled")
