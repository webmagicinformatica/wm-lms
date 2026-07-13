"""merge certificates and subscription trial heads

Revision ID: f4a8c2e6b1d9
Revises: c1d4e7a9f2b5, e7b3d9f1a4c8
Create Date: 2026-07-10 00:10:00.000000
"""
from typing import Sequence, Union


revision: str = 'f4a8c2e6b1d9'
down_revision: Union[str, Sequence[str], None] = ('c1d4e7a9f2b5', 'e7b3d9f1a4c8')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
