"""cv_profiles: structured CV per learner for the CV maker

Revision ID: e9c5f3a7b1d2
Revises: d8b4e2f6a0c9
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "e9c5f3a7b1d2"
down_revision = "d8b4e2f6a0c9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "cv_profiles",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("data", sa.JSON(), nullable=False, server_default="{}"),
        sa.Column("theme", sa.String(32), nullable=False, server_default="modern"),
        sa.Column("source_file_name", sa.String(255), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_cv_profiles_user_id", "cv_profiles", ["user_id"], unique=True)


def downgrade() -> None:
    op.drop_table("cv_profiles")
