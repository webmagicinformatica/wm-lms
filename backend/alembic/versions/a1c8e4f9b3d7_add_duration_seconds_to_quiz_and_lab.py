"""add duration_seconds to quizzes and labs

Revision ID: a1c8e4f9b3d7
Revises: 438bdbff3e63
Create Date: 2026-07-13 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a1c8e4f9b3d7'
down_revision: Union[str, Sequence[str], None] = '438bdbff3e63'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('quizzes', sa.Column('duration_seconds', sa.Integer(), nullable=True))
    op.add_column('labs', sa.Column('duration_seconds', sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column('labs', 'duration_seconds')
    op.drop_column('quizzes', 'duration_seconds')
