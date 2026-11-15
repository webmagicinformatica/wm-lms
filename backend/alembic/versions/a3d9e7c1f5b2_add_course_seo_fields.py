"""add seo_title, seo_description to courses

Revision ID: a3d9e7c1f5b2
Revises: c8e4a2f6b1d9
Create Date: 2026-11-15 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a3d9e7c1f5b2'
down_revision: Union[str, Sequence[str], None] = 'c8e4a2f6b1d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('courses', sa.Column('seo_title', sa.String(length=255), nullable=True))
    op.add_column('courses', sa.Column('seo_description', sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column('courses', 'seo_description')
    op.drop_column('courses', 'seo_title')
