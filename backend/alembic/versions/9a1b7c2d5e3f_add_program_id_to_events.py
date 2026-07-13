"""add program_id to events

Revision ID: 9a1b7c2d5e3f
Revises: 05340222ca34
Create Date: 2026-07-08 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '9a1b7c2d5e3f'
down_revision: Union[str, Sequence[str], None] = '05340222ca34'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('events', sa.Column('program_id', sa.Uuid(), nullable=True))
    op.create_foreign_key(
        'fk_events_program_id_programs', 'events', 'programs', ['program_id'], ['id']
    )


def downgrade() -> None:
    op.drop_constraint('fk_events_program_id_programs', 'events', type_='foreignkey')
    op.drop_column('events', 'program_id')
