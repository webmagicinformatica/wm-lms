"""career_profiles: Premium onboarding answers

Revision ID: f1a7c3e9b5d4
Revises: e9c5f3a7b1d2
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "f1a7c3e9b5d4"
down_revision = "e9c5f3a7b1d2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "career_profiles",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("answers", sa.JSON(), nullable=False, server_default="{}"),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("skipped_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_career_profiles_user_id", "career_profiles", ["user_id"], unique=True)


def downgrade() -> None:
    op.drop_table("career_profiles")
