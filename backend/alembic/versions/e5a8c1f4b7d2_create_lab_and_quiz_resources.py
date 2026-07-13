"""create lab and quiz resources

Extends the Lesson.resources (reference doc / external link) pattern to
Lab and Quiz, so the same two attachment kinds are available uniformly
across all three content types.

Revision ID: e5a8c1f4b7d2
Revises: e2f6a9c3d7b1
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e5a8c1f4b7d2'
down_revision: Union[str, Sequence[str], None] = 'e2f6a9c3d7b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'lab_resources',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('lab_id', sa.Uuid(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('type', sa.Enum('EXTERNAL_LINK', 'FILE', name='lab_resource_type'), nullable=False),
        sa.Column('url', sa.String(length=1024), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['lab_id'], ['labs.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'quiz_resources',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('quiz_id', sa.Uuid(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('type', sa.Enum('EXTERNAL_LINK', 'FILE', name='quiz_resource_type'), nullable=False),
        sa.Column('url', sa.String(length=1024), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['quiz_id'], ['quizzes.id']),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('quiz_resources')
    op.execute('DROP TYPE quiz_resource_type')
    op.drop_table('lab_resources')
    op.execute('DROP TYPE lab_resource_type')
