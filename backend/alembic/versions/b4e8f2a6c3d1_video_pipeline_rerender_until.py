"""video pipeline: rerender_until on video_pipeline_lessons (P10-41)

Revision ID: b4e8f2a6c3d1
Revises: a3d7e1c9b5f2
"""

import sqlalchemy as sa
from alembic import op

revision = "b4e8f2a6c3d1"
down_revision = "a3d7e1c9b5f2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("video_pipeline_lessons", sa.Column("rerender_until", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("video_pipeline_lessons", "rerender_until")
