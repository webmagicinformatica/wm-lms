"""drop course_type and course-level batches

Course-level course_type (self-paced/instructor-led) and Batch scheduling
are superseded by Classroom (formerly Program), which now owns scheduled/
batch delivery. No orders, enrollments, or events reference a course-level
batch_id (verified before writing this migration), and every existing
course is SELF_PACED, so this is a clean removal with no live data loss.

Revision ID: d8f3a6c2b9e5
Revises: b1f4e8a2c6d9
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd8f3a6c2b9e5'
down_revision: Union[str, Sequence[str], None] = 'b1f4e8a2c6d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint('cart_items_batch_id_fkey', 'cart_items', type_='foreignkey')
    op.drop_column('cart_items', 'batch_id')

    op.drop_constraint('orders_batch_id_fkey', 'orders', type_='foreignkey')
    op.drop_column('orders', 'batch_id')

    op.drop_constraint('enrollments_batch_id_fkey', 'enrollments', type_='foreignkey')
    op.drop_column('enrollments', 'batch_id')

    op.drop_constraint('events_batch_id_fkey', 'events', type_='foreignkey')
    op.drop_column('events', 'batch_id')

    op.drop_table('batches')
    op.execute('DROP TYPE batch_status')
    op.execute('DROP TYPE delivery_mode')

    op.drop_column('courses', 'course_type')
    op.execute('DROP TYPE course_type')


def downgrade() -> None:
    course_type_enum = sa.Enum(
        'SELF_PACED', 'ONLINE_INSTRUCTOR_LED', 'OFFLINE_INSTRUCTOR_LED', name='course_type'
    )
    course_type_enum.create(op.get_bind(), checkfirst=True)
    op.add_column(
        'courses',
        sa.Column('course_type', course_type_enum, nullable=False, server_default='SELF_PACED'),
    )
    op.alter_column('courses', 'course_type', server_default=None)

    op.create_table(
        'batches',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('course_id', sa.Uuid(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('delivery_mode', sa.Enum('ONLINE', 'OFFLINE', name='delivery_mode'), nullable=False),
        sa.Column('start_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('location', sa.String(length=500), nullable=True),
        sa.Column('max_seats', sa.Integer(), nullable=True),
        sa.Column(
            'status',
            sa.Enum('SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED', name='batch_status'),
            nullable=False,
        ),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['course_id'], ['courses.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    op.add_column('events', sa.Column('batch_id', sa.Uuid(), nullable=True))
    op.create_foreign_key('events_batch_id_fkey', 'events', 'batches', ['batch_id'], ['id'])

    op.add_column('enrollments', sa.Column('batch_id', sa.Uuid(), nullable=True))
    op.create_foreign_key('enrollments_batch_id_fkey', 'enrollments', 'batches', ['batch_id'], ['id'])

    op.add_column('orders', sa.Column('batch_id', sa.Uuid(), nullable=True))
    op.create_foreign_key('orders_batch_id_fkey', 'orders', 'batches', ['batch_id'], ['id'])

    op.add_column('cart_items', sa.Column('batch_id', sa.Uuid(), nullable=True))
    op.create_foreign_key('cart_items_batch_id_fkey', 'cart_items', 'batches', ['batch_id'], ['id'])
