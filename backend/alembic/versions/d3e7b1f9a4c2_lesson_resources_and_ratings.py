"""lesson resources and ratings

Revision ID: d3e7b1f9a4c2
Revises: c9f4a2e8d1b6
Create Date: 2026-07-09 15:00:00.000000

Adds per-lesson resources (an external link or downloadable file authored
for one specific Lesson -- unlike Lab/ReferenceDocument these aren't reusable
across lessons, so lesson_resources points at lesson_id directly with no
attachment/join table) and per-lesson student ratings (one row per
(user, lesson), mirroring the enrollments uniqueness pattern).
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd3e7b1f9a4c2'
down_revision: Union[str, Sequence[str], None] = 'c9f4a2e8d1b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # create_table() auto-creates a Postgres enum type referenced by one of
    # its columns as a side effect -- no manual create() needed (or wanted;
    # it would duplicate-error against the one create_table just made).
    lesson_resource_type = sa.Enum('EXTERNAL_LINK', 'FILE', name='lesson_resource_type')

    op.create_table(
        'lesson_resources',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('lesson_id', sa.Uuid(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('type', lesson_resource_type, nullable=False),
        sa.Column('url', sa.String(length=1024), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'lesson_ratings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('lesson_id', sa.Uuid(), nullable=False),
        sa.Column('rating', sa.Integer(), nullable=False),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'lesson_id', name='uq_lesson_rating_user_lesson'),
    )


def downgrade() -> None:
    op.drop_table('lesson_ratings')
    op.drop_table('lesson_resources')
    sa.Enum(name='lesson_resource_type').drop(op.get_bind())
