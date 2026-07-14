"""add avatar_url to student_profiles

Revision ID: a4d6f9c2b8e1
Revises: 1b5262a46869
Create Date: 2026-07-14 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a4d6f9c2b8e1'
down_revision: Union[str, Sequence[str], None] = '1b5262a46869'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'student_profiles', sa.Column('avatar_url', sa.String(length=1024), nullable=True)
    )


def downgrade() -> None:
    op.drop_column('student_profiles', 'avatar_url')
