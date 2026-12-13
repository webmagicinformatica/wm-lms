"""Lesson video tracks: other-language versions of a lesson video (Phase 9c)

Revision ID: c3f7a1d9e5b2
Revises: b9e4c2a6d8f1
Create Date: 2026-12-13
"""

import sqlalchemy as sa
from alembic import op

revision = "c3f7a1d9e5b2"
down_revision = "b9e4c2a6d8f1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "lesson_video_tracks",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("lesson_id", sa.Uuid(), sa.ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("lang", sa.String(8), nullable=False),
        sa.Column("video_url", sa.String(1024), nullable=True),
        sa.Column("duration_seconds", sa.Integer(), nullable=True),
        sa.Column("upload_id", sa.Uuid(), nullable=True),
        sa.Column("attached_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("lesson_id", "lang", name="uq_lesson_video_track_lang"),
    )
    op.create_index("ix_lesson_video_tracks_lesson_id", "lesson_video_tracks", ["lesson_id"])


def downgrade() -> None:
    op.drop_index("ix_lesson_video_tracks_lesson_id", table_name="lesson_video_tracks")
    op.drop_table("lesson_video_tracks")
