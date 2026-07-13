"""add who_this_is_for, prerequisites, learning_outcomes to courses

Revision ID: f7b1c9e3a5d2
Revises: e5f8a3c7b2d9
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'f7b1c9e3a5d2'
down_revision: Union[str, Sequence[str], None] = 'e5f8a3c7b2d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    for column in ('who_this_is_for', 'prerequisites', 'learning_outcomes'):
        op.add_column(
            'courses',
            sa.Column(column, sa.JSON(), nullable=False, server_default='[]'),
        )
        op.alter_column('courses', column, server_default=None)


def downgrade() -> None:
    for column in ('who_this_is_for', 'prerequisites', 'learning_outcomes'):
        op.drop_column('courses', column)
