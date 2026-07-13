"""create google_reviews table

Revision ID: 05340222ca34
Revises: 29c0ed2739fc
Create Date: 2026-07-09 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '05340222ca34'
down_revision: Union[str, Sequence[str], None] = '29c0ed2739fc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'google_reviews',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('author_name', sa.String(length=255), nullable=True),
        sa.Column('profile_photo_url', sa.String(length=1024), nullable=True),
        sa.Column('rating', sa.Numeric(precision=2, scale=1), nullable=False),
        sa.Column('text', sa.Text(), nullable=True),
        sa.Column('relative_time_description', sa.String(length=100), nullable=True),
        sa.Column('review_time', sa.Integer(), nullable=True),
        sa.Column('fetched_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('google_reviews')
