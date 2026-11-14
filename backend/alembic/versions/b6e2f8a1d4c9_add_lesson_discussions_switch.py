"""add lesson discussions switch

Revision ID: b6e2f8a1d4c9
Revises: a9d4e1b7c3f8
Create Date: 2026-11-14 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b6e2f8a1d4c9'
down_revision: Union[str, Sequence[str], None] = 'a9d4e1b7c3f8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'site_features',
        sa.Column('lesson_discussions_enabled', sa.Boolean(), nullable=False, server_default=sa.true()),
    )


def downgrade() -> None:
    op.drop_column('site_features', 'lesson_discussions_enabled')
