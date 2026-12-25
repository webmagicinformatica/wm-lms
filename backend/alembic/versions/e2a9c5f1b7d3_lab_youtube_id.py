"""Keep a lab's YouTube id when its walkthrough comes off the site (P8-40)

Adds video_pipeline_labs.youtube_id: `clear_youtube_lab_videos` stores the YouTube id here before it clears the
lab's video, and `restore_youtube_lab_videos` puts it back from here. The downgrade drops the column (any saved
ids go with it).

Revision ID: e2a9c5f1b7d3
Revises: e9b4c2d7a1f6
Create Date: 2026-12-24
"""

import sqlalchemy as sa
from alembic import op

revision = "e2a9c5f1b7d3"
down_revision = "e9b4c2d7a1f6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("video_pipeline_labs", sa.Column("youtube_id", sa.String(32), nullable=True))


def downgrade() -> None:
    op.drop_column("video_pipeline_labs", "youtube_id")
