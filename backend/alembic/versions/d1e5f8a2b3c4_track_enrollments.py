"""track_enrollments: learners explicitly start learning paths, career tracks
and certification tracks

Revision ID: d1e5f8a2b3c4
Revises: c7d2e9f4a1b6
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "d1e5f8a2b3c4"
down_revision = "c7d2e9f4a1b6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "track_enrollments",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("track_id", sa.Uuid(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "kind", "track_id", name="uq_track_enrollment"),
    )
    op.create_index("ix_track_enrollments_user_id", "track_enrollments", ["user_id"])
    op.create_index("ix_track_enrollments_track_id", "track_enrollments", ["track_id"])


def downgrade() -> None:
    op.drop_index("ix_track_enrollments_track_id", "track_enrollments")
    op.drop_index("ix_track_enrollments_user_id", "track_enrollments")
    op.drop_table("track_enrollments")
