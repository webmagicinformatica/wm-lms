"""video pipeline: rerender_until on video_pipeline_labs (LV-15)

An admin-approved window in which the pipeline may replace a lab's own Blob video after the 3-day window, like
video_pipeline_lessons.rerender_until (P10-41).

Revision ID: c7e3a9d1f5b2
Revises: 2aaf6cab82e5
"""

import sqlalchemy as sa
from alembic import op

revision = "c7e3a9d1f5b2"
down_revision = "2aaf6cab82e5"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("video_pipeline_labs", sa.Column("rerender_until", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("video_pipeline_labs", "rerender_until")
