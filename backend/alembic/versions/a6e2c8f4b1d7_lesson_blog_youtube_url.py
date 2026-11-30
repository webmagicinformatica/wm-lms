"""YouTube in learning (P6-06): a related channel video per lesson and blog post

- lessons.youtube_url, blog_posts.youtube_url: nullable; validated and
  normalised by the API (services/youtube.normalize_youtube_url) and shown
  with a lite embed that loads the player only on click.

Revision ID: a6e2c8f4b1d7
Revises: a6c3e9f1b7d4
Create Date: 2026-11-30
"""

import sqlalchemy as sa
from alembic import op

revision = "a6e2c8f4b1d7"
down_revision = "a6c3e9f1b7d4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("lessons", sa.Column("youtube_url", sa.String(length=255), nullable=True))
    op.add_column("blog_posts", sa.Column("youtube_url", sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column("blog_posts", "youtube_url")
    op.drop_column("lessons", "youtube_url")
