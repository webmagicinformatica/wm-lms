"""Lab videos from the video pipeline: upload state and other-language tracks (P9-30)

Revision ID: d8b3f6a2c9e4
Revises: c3f7a1d9e5b2
Create Date: 2026-12-15
"""

import sqlalchemy as sa
from alembic import op

revision = "d8b3f6a2c9e4"
down_revision = "c3f7a1d9e5b2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "video_pipeline_labs",
        sa.Column("lab_id", sa.Uuid(), sa.ForeignKey("labs.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("upload_id", sa.Uuid(), nullable=True),
        sa.Column("attached_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "lab_video_tracks",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("lab_id", sa.Uuid(), sa.ForeignKey("labs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("lang", sa.String(8), nullable=False),
        sa.Column("video_url", sa.String(1024), nullable=True),
        sa.Column("duration_seconds", sa.Integer(), nullable=True),
        sa.Column("upload_id", sa.Uuid(), nullable=True),
        sa.Column("attached_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("lab_id", "lang", name="uq_lab_video_track_lang"),
    )
    op.create_index("ix_lab_video_tracks_lab_id", "lab_video_tracks", ["lab_id"])


def downgrade() -> None:
    op.drop_index("ix_lab_video_tracks_lab_id", table_name="lab_video_tracks")
    op.drop_table("lab_video_tracks")
    op.drop_table("video_pipeline_labs")
