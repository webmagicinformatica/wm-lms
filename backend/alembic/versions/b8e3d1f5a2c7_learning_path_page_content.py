"""learning path page content: outcomes, audience, prerequisites, faqs,
per-course stage label, and exam code/level on certification tools

Revision ID: b8e3d1f5a2c7
Revises: c5d9e2a7f4b1
Create Date: 2026-11-16 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b8e3d1f5a2c7'
down_revision: Union[str, Sequence[str], None] = 'c5d9e2a7f4b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    for column in ('outcomes', 'faqs'):
        op.add_column(
            'learning_paths',
            sa.Column(column, sa.JSON(), nullable=False, server_default='[]'),
        )
        op.alter_column('learning_paths', column, server_default=None)
    op.add_column('learning_paths', sa.Column('audience', sa.Text(), nullable=True))
    op.add_column('learning_paths', sa.Column('prerequisites', sa.Text(), nullable=True))
    op.add_column('learning_path_courses', sa.Column('stage', sa.String(length=120), nullable=True))
    op.add_column('tools', sa.Column('exam_code', sa.String(length=50), nullable=True))
    op.add_column('tools', sa.Column('level', sa.String(length=50), nullable=True))


def downgrade() -> None:
    op.drop_column('tools', 'level')
    op.drop_column('tools', 'exam_code')
    op.drop_column('learning_path_courses', 'stage')
    op.drop_column('learning_paths', 'prerequisites')
    op.drop_column('learning_paths', 'audience')
    op.drop_column('learning_paths', 'faqs')
    op.drop_column('learning_paths', 'outcomes')
