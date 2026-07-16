"""add source to google_reviews

Revision ID: a3e7c1b4d8f2
Revises: d5f8b2c4a1e7
Create Date: 2026-07-16 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a3e7c1b4d8f2'
down_revision: Union[str, Sequence[str], None] = 'd5f8b2c4a1e7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'google_reviews',
        sa.Column('source', sa.String(length=20), nullable=False, server_default='google'),
    )


def downgrade() -> None:
    op.drop_column('google_reviews', 'source')
