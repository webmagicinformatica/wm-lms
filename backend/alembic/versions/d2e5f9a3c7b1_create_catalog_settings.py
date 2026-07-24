"""create catalog settings

Revision ID: d2e5f9a3c7b1
Revises: c1a4e8f2b6d3
Create Date: 2026-07-24 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd2e5f9a3c7b1'
down_revision: Union[str, Sequence[str], None] = 'c1a4e8f2b6d3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'catalog_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('courses_page_size', sa.Integer(), nullable=False, server_default='12'),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('catalog_settings')
