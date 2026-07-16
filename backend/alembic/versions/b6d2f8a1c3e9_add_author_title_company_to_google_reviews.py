"""add author_title/author_company to google_reviews

Revision ID: b6d2f8a1c3e9
Revises: a3e7c1b4d8f2
Create Date: 2026-07-16 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b6d2f8a1c3e9'
down_revision: Union[str, Sequence[str], None] = 'a3e7c1b4d8f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('google_reviews', sa.Column('author_title', sa.String(length=255), nullable=True))
    op.add_column('google_reviews', sa.Column('author_company', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('google_reviews', 'author_company')
    op.drop_column('google_reviews', 'author_title')
