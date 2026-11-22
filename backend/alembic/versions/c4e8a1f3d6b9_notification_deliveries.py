"""notification_deliveries: one row per come-back reminder, with click and
came-back tracking

Revision ID: c4e8a1f3d6b9
Revises: b7d2e4f6a8c1
Create Date: 2026-11-22
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "c4e8a1f3d6b9"
down_revision = "b7d2e4f6a8c1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "notification_deliveries",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("log_id", sa.Uuid(), sa.ForeignKey("notification_log.id", ondelete="SET NULL"), nullable=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("course_id", sa.Uuid(), sa.ForeignKey("courses.id", ondelete="SET NULL"), nullable=True),
        sa.Column("kind", postgresql.ENUM(name="notification_kind", create_type=False), nullable=False),
        sa.Column("channel", sa.String(16), nullable=False),
        sa.Column("target_url", sa.String(1024), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("clicked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("returned_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_notification_deliveries_log_id", "notification_deliveries", ["log_id"])
    op.create_index("ix_notification_deliveries_user_id", "notification_deliveries", ["user_id"])
    op.create_index("ix_notification_deliveries_sent_at", "notification_deliveries", ["sent_at"])


def downgrade() -> None:
    op.drop_table("notification_deliveries")
