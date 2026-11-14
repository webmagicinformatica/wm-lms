"""add is_preview to labs

Revision ID: f3a8c2e6d9b4
Revises: e7b3c9d1f5a2
Create Date: 2026-11-14 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'f3a8c2e6d9b4'
down_revision: Union[str, Sequence[str], None] = 'e7b3c9d1f5a2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('labs', sa.Column('is_preview', sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    op.drop_column('labs', 'is_preview')
