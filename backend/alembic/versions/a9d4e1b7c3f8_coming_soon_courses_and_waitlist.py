"""coming-soon course status and course waitlist

Revision ID: a9d4e1b7c3f8
Revises: f3a8c2e6d9b4
Create Date: 2026-11-14 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a9d4e1b7c3f8'
down_revision: Union[str, Sequence[str], None] = 'f3a8c2e6d9b4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ADD VALUE can't run inside a transaction block on older Postgres.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE course_status ADD VALUE IF NOT EXISTS 'COMING_SOON'")

    op.create_table(
        'course_waitlist',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('course_id', sa.Uuid(), sa.ForeignKey('courses.id', ondelete='CASCADE'), nullable=False),
        sa.Column('user_id', sa.Uuid(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('phone', sa.String(length=32), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('course_id', 'email', name='uq_course_waitlist_email'),
    )
    op.create_index('ix_course_waitlist_course_id', 'course_waitlist', ['course_id'])


def downgrade() -> None:
    op.drop_index('ix_course_waitlist_course_id', table_name='course_waitlist')
    op.drop_table('course_waitlist')
    # Postgres can't drop an enum value; COMING_SOON stays in course_status.
