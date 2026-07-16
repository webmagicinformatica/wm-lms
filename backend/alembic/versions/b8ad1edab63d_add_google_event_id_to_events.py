"""add google_event_id to events

Revision ID: b8ad1edab63d
Revises: c7e2a9f4b1d8
Create Date: 2026-07-16 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b8ad1edab63d'
down_revision: Union[str, Sequence[str], None] = 'c7e2a9f4b1d8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('events', sa.Column('google_event_id', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('events', 'google_event_id')
