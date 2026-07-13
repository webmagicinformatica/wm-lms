"""add highlights to courses

Revision ID: e4c8b2a1f6d9
Revises: d1a5f7b9c3e6
Create Date: 2026-07-09 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e4c8b2a1f6d9'
down_revision: Union[str, Sequence[str], None] = 'd1a5f7b9c3e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'courses',
        sa.Column('highlights', sa.JSON(), nullable=False, server_default='[]'),
    )
    op.alter_column('courses', 'highlights', server_default=None)


def downgrade() -> None:
    op.drop_column('courses', 'highlights')
