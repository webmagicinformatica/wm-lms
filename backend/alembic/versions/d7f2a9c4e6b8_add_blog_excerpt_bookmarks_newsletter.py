"""add blog excerpt, blog post bookmarks, newsletter subscribers

Revision ID: d7f2a9c4e6b8
Revises: 44ff73775ef8
Create Date: 2026-07-13 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd7f2a9c4e6b8'
down_revision: Union[str, Sequence[str], None] = '44ff73775ef8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('blog_posts', sa.Column('excerpt', sa.String(length=500), nullable=True))

    op.create_table(
        'blog_post_bookmarks',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('blog_post_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['blog_post_id'], ['blog_posts.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'blog_post_id', name='uq_blog_bookmark_user_post'),
    )

    op.create_table(
        'newsletter_subscribers',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('subscribed_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        op.f('ix_newsletter_subscribers_email'), 'newsletter_subscribers', ['email'], unique=True
    )


def downgrade() -> None:
    op.drop_index(op.f('ix_newsletter_subscribers_email'), table_name='newsletter_subscribers')
    op.drop_table('newsletter_subscribers')
    op.drop_table('blog_post_bookmarks')
    op.drop_column('blog_posts', 'excerpt')
