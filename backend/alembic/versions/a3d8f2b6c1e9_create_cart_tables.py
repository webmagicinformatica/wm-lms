"""create cart_items and cart_checkouts tables

Revision ID: a3d8f2b6c1e9
Revises: f1e3a7c9b2d4
Create Date: 2026-07-09 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'a3d8f2b6c1e9'
down_revision: Union[str, Sequence[str], None] = 'f1e3a7c9b2d4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'cart_checkouts',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('amount', sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column('currency', sa.String(length=3), nullable=False),
        sa.Column(
            'status',
            postgresql.ENUM(
                'CREATED', 'PAID', 'FAILED', 'CANCELLED', name='order_status', create_type=False
            ),
            nullable=False,
        ),
        sa.Column(
            'payment_method',
            postgresql.ENUM('RAZORPAY', 'MANUAL', 'FREE', name='payment_method', create_type=False),
            nullable=False,
        ),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('paid_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'cart_items',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('course_id', sa.Uuid(), nullable=True),
        sa.Column('program_id', sa.Uuid(), nullable=True),
        sa.Column('batch_id', sa.Uuid(), nullable=True),
        sa.Column('program_batch_id', sa.Uuid(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['course_id'], ['courses.id']),
        sa.ForeignKeyConstraint(['program_id'], ['programs.id']),
        sa.ForeignKeyConstraint(['batch_id'], ['batches.id']),
        sa.ForeignKeyConstraint(['program_batch_id'], ['program_batches.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_cart_items_user_id', 'cart_items', ['user_id'])

    op.add_column('orders', sa.Column('cart_checkout_id', sa.Uuid(), nullable=True))
    op.create_foreign_key(
        'fk_orders_cart_checkout_id', 'orders', 'cart_checkouts', ['cart_checkout_id'], ['id']
    )

    op.alter_column('razorpay_payments', 'order_id', existing_type=sa.Uuid(), nullable=True)
    op.add_column('razorpay_payments', sa.Column('cart_checkout_id', sa.Uuid(), nullable=True))
    op.create_foreign_key(
        'fk_razorpay_payments_cart_checkout_id',
        'razorpay_payments',
        'cart_checkouts',
        ['cart_checkout_id'],
        ['id'],
    )
    op.create_index('ix_razorpay_payments_cart_checkout_id', 'razorpay_payments', ['cart_checkout_id'])


def downgrade() -> None:
    op.drop_index('ix_razorpay_payments_cart_checkout_id', table_name='razorpay_payments')
    op.drop_constraint('fk_razorpay_payments_cart_checkout_id', 'razorpay_payments', type_='foreignkey')
    op.drop_column('razorpay_payments', 'cart_checkout_id')
    op.alter_column('razorpay_payments', 'order_id', existing_type=sa.Uuid(), nullable=False)

    op.drop_constraint('fk_orders_cart_checkout_id', 'orders', type_='foreignkey')
    op.drop_column('orders', 'cart_checkout_id')

    op.drop_index('ix_cart_items_user_id', table_name='cart_items')
    op.drop_table('cart_items')
    op.drop_table('cart_checkouts')
