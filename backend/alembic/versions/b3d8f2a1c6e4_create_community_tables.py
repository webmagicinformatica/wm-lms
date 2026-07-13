"""create community tables

Revision ID: b3d8f2a1c6e4
Revises: 4625511c0f3b
Create Date: 2026-07-12 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b3d8f2a1c6e4'
down_revision: Union[str, Sequence[str], None] = '4625511c0f3b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'community_posts',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('scope', sa.Enum('COURSE', 'CLASSROOM', 'LESSON', 'GLOBAL', name='community_scope'), nullable=False),
        sa.Column('course_id', sa.Uuid(), nullable=True),
        sa.Column('classroom_id', sa.Uuid(), nullable=True),
        sa.Column('lesson_id', sa.Uuid(), nullable=True),
        sa.Column('parent_id', sa.Uuid(), nullable=True),
        sa.Column('author_id', sa.Uuid(), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('is_pinned', sa.Boolean(), nullable=False),
        sa.Column('is_removed', sa.Boolean(), nullable=False),
        sa.Column('removed_reason', sa.Text(), nullable=True),
        sa.Column('removed_by_id', sa.Uuid(), nullable=True),
        sa.Column('removed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['course_id'], ['courses.id']),
        sa.ForeignKeyConstraint(['classroom_id'], ['classrooms.id']),
        sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id']),
        sa.ForeignKeyConstraint(['parent_id'], ['community_posts.id']),
        sa.ForeignKeyConstraint(['author_id'], ['users.id']),
        sa.ForeignKeyConstraint(['removed_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_community_posts_course_id', 'community_posts', ['course_id'])
    op.create_index('ix_community_posts_classroom_id', 'community_posts', ['classroom_id'])
    op.create_index('ix_community_posts_lesson_id', 'community_posts', ['lesson_id'])
    op.create_index('ix_community_posts_parent_id', 'community_posts', ['parent_id'])

    op.create_table(
        'community_upvotes',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('post_id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['post_id'], ['community_posts.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('post_id', 'user_id', name='uq_community_upvote_post_user'),
    )

    op.create_table(
        'community_reports',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('post_id', sa.Uuid(), nullable=False),
        sa.Column('reporter_id', sa.Uuid(), nullable=False),
        sa.Column('reason', sa.Text(), nullable=False),
        sa.Column('status', sa.Enum('PENDING', 'RESOLVED', 'DISMISSED', name='community_report_status'), nullable=False),
        sa.Column('resolved_by_id', sa.Uuid(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['post_id'], ['community_posts.id']),
        sa.ForeignKeyConstraint(['reporter_id'], ['users.id']),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('post_id', 'reporter_id', name='uq_community_report_post_reporter'),
    )


def downgrade() -> None:
    op.drop_table('community_reports')
    op.drop_table('community_upvotes')
    op.drop_index('ix_community_posts_parent_id', table_name='community_posts')
    op.drop_index('ix_community_posts_lesson_id', table_name='community_posts')
    op.drop_index('ix_community_posts_classroom_id', table_name='community_posts')
    op.drop_index('ix_community_posts_course_id', table_name='community_posts')
    op.drop_table('community_posts')
    sa.Enum(name='community_report_status').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='community_scope').drop(op.get_bind(), checkfirst=True)
