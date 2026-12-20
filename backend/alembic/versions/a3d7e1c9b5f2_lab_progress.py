"""Lab progress: a learner marks a lab done (P10-22)

One row per (user, lab), the lab twin of lesson_progress. Labs and passed quizzes now count toward course progress
and certificates alongside lessons (P10-25).

Revision ID: a3d7e1c9b5f2
Revises: f6b2d8a4c1e7
Create Date: 2026-12-20
"""

import sqlalchemy as sa
from alembic import op

revision = "a3d7e1c9b5f2"
down_revision = "f6b2d8a4c1e7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "lab_progress",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("lab_id", sa.Uuid(), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["lab_id"], ["labs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "lab_id", name="uq_lab_progress_user_lab"),
    )
    op.create_index("ix_lab_progress_user_id", "lab_progress", ["user_id"])
    op.create_index("ix_lab_progress_lab_id", "lab_progress", ["lab_id"])


def downgrade() -> None:
    op.drop_index("ix_lab_progress_lab_id", table_name="lab_progress")
    op.drop_index("ix_lab_progress_user_id", table_name="lab_progress")
    op.drop_table("lab_progress")
