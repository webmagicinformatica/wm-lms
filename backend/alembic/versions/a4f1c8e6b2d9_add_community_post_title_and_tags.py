"""add community post title and tags

Revision ID: a4f1c8e6b2d9
Revises: d4f8b2a6c1e9
Create Date: 2026-07-26 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a4f1c8e6b2d9'
down_revision: Union[str, Sequence[str], None] = 'd4f8b2a6c1e9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('community_posts', sa.Column('title', sa.String(length=255), nullable=True))
    op.create_table(
        'community_post_tags',
        sa.Column('community_post_id', sa.Uuid(), nullable=False),
        sa.Column('tag_id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['community_post_id'], ['community_posts.id']),
        sa.ForeignKeyConstraint(['tag_id'], ['tags.id']),
        sa.PrimaryKeyConstraint('community_post_id', 'tag_id'),
    )


def downgrade() -> None:
    op.drop_table('community_post_tags')
    op.drop_column('community_posts', 'title')
