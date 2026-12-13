"""Video pipeline (Phase 8d): pipeline token + course priority on the studio settings, video_pipeline_lessons

Revision ID: a7d3e9b5c1f8
Revises: f3c9e5a7b2d4
Create Date: 2026-12-13
"""

import sqlalchemy as sa
from alembic import op

revision = "a7d3e9b5c1f8"
down_revision = "f3c9e5a7b2d4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("course_studio_settings", sa.Column("pipeline_token_hash", sa.String(64), nullable=True))
    op.add_column("course_studio_settings", sa.Column("pipeline_token_hint", sa.String(8), nullable=True))
    op.add_column(
        "course_studio_settings",
        sa.Column("pipeline_course_ids", sa.JSON(), nullable=False, server_default="[]"),
    )
    op.create_table(
        "video_pipeline_lessons",
        sa.Column(
            "lesson_id", sa.Uuid(), sa.ForeignKey("lessons.id", ondelete="CASCADE"), primary_key=True
        ),
        sa.Column("claimed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("status", sa.String(10), nullable=False, server_default="claimed"),
        sa.Column("upload_id", sa.Uuid(), nullable=True),
        sa.Column("youtube_id", sa.String(11), nullable=True),
        sa.Column("attached_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_video_pipeline_lessons_status", "video_pipeline_lessons", ["status"])


def downgrade() -> None:
    op.drop_index("ix_video_pipeline_lessons_status", table_name="video_pipeline_lessons")
    op.drop_table("video_pipeline_lessons")
    op.drop_column("course_studio_settings", "pipeline_course_ids")
    op.drop_column("course_studio_settings", "pipeline_token_hint")
    op.drop_column("course_studio_settings", "pipeline_token_hash")
