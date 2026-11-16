"""create lesson notes

Revision ID: c5d9e2a7f4b1
Revises: b7e2d4f1a9c3
Create Date: 2026-11-16 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c5d9e2a7f4b1'
down_revision: Union[str, Sequence[str], None] = 'b7e2d4f1a9c3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'lesson_notes',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('lesson_id', sa.Uuid(), nullable=False),
        sa.Column('body', sa.Text(), nullable=False, server_default=''),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'lesson_id', name='uq_lesson_note_user_lesson'),
    )
    op.create_index('ix_lesson_notes_lesson_id', 'lesson_notes', ['lesson_id'])


def downgrade() -> None:
    op.drop_index('ix_lesson_notes_lesson_id', table_name='lesson_notes')
    op.drop_table('lesson_notes')
