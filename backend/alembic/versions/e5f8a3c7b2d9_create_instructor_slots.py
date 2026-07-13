"""create instructor slots (1:1 office-hours booking)

Revision ID: e5f8a3c7b2d9
Revises: d21a5af3f365
Create Date: 2026-07-09 18:00:00.000000

Adds InstructorSlot: a bookable time window an instructor opens up for 1:1
doubt-solving, single-use (OPEN -> BOOKED by one student, or back to OPEN if
that student cancels). Booking itself is gated to Premium subscribers at the
API layer (require_premium_access), not enforced in the schema.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e5f8a3c7b2d9'
down_revision: Union[str, Sequence[str], None] = 'd21a5af3f365'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    instructor_slot_status = sa.Enum('OPEN', 'BOOKED', name='instructor_slot_status')

    op.create_table(
        'instructor_slots',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('instructor_id', sa.Uuid(), nullable=False),
        sa.Column('starts_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('ends_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('status', instructor_slot_status, nullable=False),
        sa.Column('student_id', sa.Uuid(), nullable=True),
        sa.Column('topic', sa.Text(), nullable=True),
        sa.Column('meeting_url', sa.String(length=1024), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('booked_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['instructor_id'], ['users.id']),
        sa.ForeignKeyConstraint(['student_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('instructor_slots')
    sa.Enum(name='instructor_slot_status').drop(op.get_bind())
