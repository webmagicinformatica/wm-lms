"""add included_in_subscription to courses

Revision ID: d1a5f7b9c3e6
Revises: c7d2e9f4a1b8
Create Date: 2026-07-09 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd1a5f7b9c3e6'
down_revision: Union[str, Sequence[str], None] = 'c7d2e9f4a1b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'courses',
        sa.Column('included_in_subscription', sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.alter_column('courses', 'included_in_subscription', server_default=None)


def downgrade() -> None:
    op.drop_column('courses', 'included_in_subscription')
