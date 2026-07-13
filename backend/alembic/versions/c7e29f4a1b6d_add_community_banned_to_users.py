"""add community_banned to users

Revision ID: c7e29f4a1b6d
Revises: 4863d645ef69
Create Date: 2026-07-12 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c7e29f4a1b6d'
down_revision: Union[str, Sequence[str], None] = '4863d645ef69'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'users',
        sa.Column('community_banned', sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.alter_column('users', 'community_banned', server_default=None)


def downgrade() -> None:
    op.drop_column('users', 'community_banned')
