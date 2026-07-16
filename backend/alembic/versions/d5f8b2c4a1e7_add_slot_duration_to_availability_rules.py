"""add configurable slot duration to availability rules

Revision ID: d5f8b2c4a1e7
Revises: c6b3e9a2f7d4
Create Date: 2026-07-16 06:00:00.000000

Adds slot_duration_minutes to instructor_availability_rules and
advisor_availability_rules (default 15, matching the new default for
one-off slots too -- see InstructorSlotCreate.duration_minutes /
AdvisorSlotCreate.duration_minutes, which aren't columns since duration is
already implicit in ends_at - starts_at for one-off slots). Lets an admin
or instructor configure the slice size instead of the previous hardcoded
30 minutes.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd5f8b2c4a1e7'
down_revision: Union[str, Sequence[str], None] = 'c6b3e9a2f7d4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'instructor_availability_rules',
        sa.Column('slot_duration_minutes', sa.Integer(), nullable=False, server_default='15'),
    )
    op.alter_column('instructor_availability_rules', 'slot_duration_minutes', server_default=None)

    op.add_column(
        'advisor_availability_rules',
        sa.Column('slot_duration_minutes', sa.Integer(), nullable=False, server_default='15'),
    )
    op.alter_column('advisor_availability_rules', 'slot_duration_minutes', server_default=None)


def downgrade() -> None:
    op.drop_column('advisor_availability_rules', 'slot_duration_minutes')
    op.drop_column('instructor_availability_rules', 'slot_duration_minutes')
