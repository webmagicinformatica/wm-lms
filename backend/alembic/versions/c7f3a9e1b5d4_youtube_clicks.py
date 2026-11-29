"""youtube_clicks: daily counts of 'Subscribe on YouTube' prompt clicks

Revision ID: c7f3a9e1b5d4
Revises: b2e6c8a4d0f1
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "c7f3a9e1b5d4"
down_revision = "b2e6c8a4d0f1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "youtube_clicks",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("placement", sa.String(32), nullable=False),
        sa.Column("count", sa.Integer(), nullable=False, server_default="0"),
        sa.UniqueConstraint("day", "placement", name="uq_youtube_click_day_placement"),
    )
    op.create_index("ix_youtube_clicks_day", "youtube_clicks", ["day"])


def downgrade() -> None:
    op.drop_table("youtube_clicks")
