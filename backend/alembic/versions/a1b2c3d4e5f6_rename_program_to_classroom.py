"""rename program to classroom

Revision ID: a1b2c3d4e5f6
Revises: a8c3f1e6b9d4
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = 'a8c3f1e6b9d4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.rename_table('programs', 'classrooms')
    op.rename_table('program_batches', 'classroom_batches')
    op.rename_table('program_courses', 'classroom_courses')
    op.rename_table('program_tags', 'classroom_tags')

    op.alter_column('classroom_batches', 'program_id', new_column_name='classroom_id')
    op.alter_column('classroom_courses', 'program_id', new_column_name='classroom_id')
    op.alter_column('classroom_tags', 'program_id', new_column_name='classroom_id')
    op.alter_column('events', 'program_id', new_column_name='classroom_id')
    op.alter_column('enrollments', 'program_batch_id', new_column_name='classroom_batch_id')
    op.alter_column('orders', 'program_id', new_column_name='classroom_id')
    op.alter_column('orders', 'program_batch_id', new_column_name='classroom_batch_id')
    op.alter_column('cart_items', 'program_id', new_column_name='classroom_id')
    op.alter_column('cart_items', 'program_batch_id', new_column_name='classroom_batch_id')

    op.execute('ALTER TYPE program_status RENAME TO classroom_status')
    op.execute('ALTER TYPE program_delivery_mode RENAME TO classroom_delivery_mode')
    op.execute('ALTER TYPE program_batch_status RENAME TO classroom_batch_status')

    op.execute('ALTER INDEX ix_programs_slug RENAME TO ix_classrooms_slug')

    op.drop_constraint('fk_events_program_id_programs', 'events', type_='foreignkey')
    op.create_foreign_key(
        'fk_events_classroom_id_classrooms', 'events', 'classrooms', ['classroom_id'], ['id']
    )


def downgrade() -> None:
    op.drop_constraint('fk_events_classroom_id_classrooms', 'events', type_='foreignkey')
    op.create_foreign_key(
        'fk_events_program_id_programs', 'events', 'programs', ['program_id'], ['id']
    )

    op.execute('ALTER INDEX ix_classrooms_slug RENAME TO ix_programs_slug')

    op.execute('ALTER TYPE classroom_batch_status RENAME TO program_batch_status')
    op.execute('ALTER TYPE classroom_delivery_mode RENAME TO program_delivery_mode')
    op.execute('ALTER TYPE classroom_status RENAME TO program_status')

    op.alter_column('cart_items', 'classroom_batch_id', new_column_name='program_batch_id')
    op.alter_column('cart_items', 'classroom_id', new_column_name='program_id')
    op.alter_column('orders', 'classroom_batch_id', new_column_name='program_batch_id')
    op.alter_column('orders', 'classroom_id', new_column_name='program_id')
    op.alter_column('enrollments', 'classroom_batch_id', new_column_name='program_batch_id')
    op.alter_column('events', 'classroom_id', new_column_name='program_id')
    op.alter_column('classroom_tags', 'classroom_id', new_column_name='program_id')
    op.alter_column('classroom_courses', 'classroom_id', new_column_name='program_id')
    op.alter_column('classroom_batches', 'classroom_id', new_column_name='program_id')

    op.rename_table('classroom_tags', 'program_tags')
    op.rename_table('classroom_courses', 'program_courses')
    op.rename_table('classroom_batches', 'program_batches')
    op.rename_table('classrooms', 'programs')
