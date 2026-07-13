"""add subscription admin controls (source, manual grants)

Revision ID: c7d2e9f4a1b8
Revises: b3f6a8c1d4e2
Create Date: 2026-07-09 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c7d2e9f4a1b8'
down_revision: Union[str, Sequence[str], None] = 'b3f6a8c1d4e2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    subscription_source = sa.Enum('RAZORPAY', 'MANUAL', name='subscription_source')
    subscription_source.create(op.get_bind(), checkfirst=True)

    op.add_column(
        'subscriptions',
        sa.Column('source', subscription_source, nullable=False, server_default='RAZORPAY'),
    )
    op.alter_column('subscriptions', 'source', server_default=None)
    op.add_column('subscriptions', sa.Column('granted_by_admin_id', sa.Uuid(), nullable=True))
    op.create_foreign_key(
        'fk_subscriptions_granted_by_admin_id_users',
        'subscriptions', 'users', ['granted_by_admin_id'], ['id'],
    )
    op.alter_column('subscriptions', 'razorpay_subscription_id', nullable=True)
    op.add_column('subscriptions', sa.Column('note', sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column('subscriptions', 'note')
    op.alter_column('subscriptions', 'razorpay_subscription_id', nullable=False)
    op.drop_constraint(
        'fk_subscriptions_granted_by_admin_id_users', 'subscriptions', type_='foreignkey'
    )
    op.drop_column('subscriptions', 'granted_by_admin_id')
    op.drop_column('subscriptions', 'source')
    sa.Enum(name='subscription_source').drop(op.get_bind(), checkfirst=True)
