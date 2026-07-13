"""merge classroom rename and lesson bookmarks heads

Revision ID: b1f4e8a2c6d9
Revises: a1b2c3d4e5f6, a8c3f1e6b9d4
Create Date: 2026-07-11 00:05:00.000000
"""
from typing import Sequence, Union


revision: str = 'b1f4e8a2c6d9'
down_revision: Union[str, Sequence[str], None] = ('a1b2c3d4e5f6', 'a8c3f1e6b9d4')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
