"""add tools and certs

Adds a `tools` table (icon-bearing, free-typed TOOL/CERT badges -- the
software a course/event/etc teaches, or the external certification it
preps students for) plus one join table per content type, mirroring the
existing tags/*_tags shape.

Revision ID: f1a2b3c4d5e6
Revises: e5a8c1f4b7d2
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'f1a2b3c4d5e6'
down_revision: Union[str, Sequence[str], None] = 'e5a8c1f4b7d2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'tools',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=150), nullable=False),
        sa.Column('slug', sa.String(length=150), nullable=False),
        sa.Column('kind', sa.Enum('TOOL', 'CERT', name='tool_kind'), nullable=False),
        sa.Column('icon_url', sa.String(length=1024), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('slug', 'kind', name='uq_tool_slug_kind'),
    )
    op.create_index(op.f('ix_tools_slug'), 'tools', ['slug'])

    for table, entity, entity_table in (
        ('course_tools', 'course_id', 'courses'),
        ('event_tools', 'event_id', 'events'),
        ('learning_path_tools', 'learning_path_id', 'learning_paths'),
        ('career_track_tools', 'career_track_id', 'career_tracks'),
        ('certification_tools', 'certification_id', 'certifications'),
        ('classroom_tools', 'classroom_id', 'classrooms'),
    ):
        op.create_table(
            table,
            sa.Column(entity, sa.Uuid(), nullable=False),
            sa.Column('tool_id', sa.Uuid(), nullable=False),
            sa.ForeignKeyConstraint([entity], [f'{entity_table}.id']),
            sa.ForeignKeyConstraint(['tool_id'], ['tools.id']),
            sa.PrimaryKeyConstraint(entity, 'tool_id'),
        )


def downgrade() -> None:
    for table in (
        'classroom_tools',
        'certification_tools',
        'career_track_tools',
        'learning_path_tools',
        'event_tools',
        'course_tools',
    ):
        op.drop_table(table)

    op.drop_index(op.f('ix_tools_slug'), table_name='tools')
    op.drop_table('tools')
    op.execute('DROP TYPE tool_kind')
