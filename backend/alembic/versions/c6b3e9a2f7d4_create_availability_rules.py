"""create recurring availability rules (Office Hours + Talk to Advisor)

Revision ID: c6b3e9a2f7d4
Revises: a2d9f5c1e8b4
Create Date: 2026-07-16 00:00:00.000000

Adds InstructorAvailabilityRule and AdvisorAvailabilityRule: weekly
recurring patterns (day_of_week + start_time + end_time, all UTC) that
app.services.availability periodically materializes into real
InstructorSlot/AdvisorSlot rows for a rolling window, additive to (and
independent of) manually-created one-off slots.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c6b3e9a2f7d4'
down_revision: Union[str, Sequence[str], None] = 'a2d9f5c1e8b4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'instructor_availability_rules',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('instructor_id', sa.Uuid(), nullable=False),
        sa.Column('day_of_week', sa.Integer(), nullable=False),
        sa.Column('start_time', sa.Time(), nullable=False),
        sa.Column('end_time', sa.Time(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['instructor_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'advisor_availability_rules',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('day_of_week', sa.Integer(), nullable=False),
        sa.Column('start_time', sa.Time(), nullable=False),
        sa.Column('end_time', sa.Time(), nullable=False),
        sa.Column('advisor_name', sa.String(length=255), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('advisor_availability_rules')
    op.drop_table('instructor_availability_rules')
