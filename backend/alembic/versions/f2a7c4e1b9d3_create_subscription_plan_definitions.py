"""create subscription_plan_definitions table

Revision ID: f2a7c4e1b9d3
Revises: e4c8b2a1f6d9
Create Date: 2026-07-09 00:00:00.000000

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'f2a7c4e1b9d3'
down_revision: Union[str, Sequence[str], None] = 'e4c8b2a1f6d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


plan_definitions_table = sa.table(
    'subscription_plan_definitions',
    sa.column('id', sa.Uuid()),
    sa.column('plan', sa.Enum('STANDARD', 'PREMIUM', name='subscription_plan')),
    sa.column('name', sa.String()),
    sa.column('price', sa.Numeric()),
    sa.column('currency', sa.String()),
    sa.column('features', sa.JSON()),
    sa.column('razorpay_plan_id', sa.String()),
    sa.column('updated_at', sa.DateTime(timezone=True)),
)


def upgrade() -> None:
    op.create_table(
        'subscription_plan_definitions',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column(
            'plan',
            postgresql.ENUM('STANDARD', 'PREMIUM', name='subscription_plan', create_type=False),
            nullable=False,
        ),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('price', sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column('currency', sa.String(length=3), nullable=False),
        sa.Column('features', sa.JSON(), nullable=False),
        sa.Column('razorpay_plan_id', sa.String(length=64), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('plan'),
    )

    now = datetime.now(timezone.utc)
    op.bulk_insert(
        plan_definitions_table,
        [
            {
                'id': uuid.uuid4(),
                'plan': 'STANDARD',
                'name': 'Standard',
                'price': 800,
                'currency': 'INR',
                'features': [
                    'Full access to every course in the catalog',
                    'Monthly group doubt-clearing session',
                    'Course completion certificate',
                    'Community forum support',
                ],
                # Real Razorpay test-mode plan created earlier this session --
                # matches what was already live in .env before this migration.
                'razorpay_plan_id': 'plan_TB6tXbaEhQIoXp',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'plan': 'PREMIUM',
                'name': 'Premium',
                'price': 1200,
                'currency': 'INR',
                'features': [
                    'Everything in Standard',
                    'Weekly live sessions with priority Q&A',
                    'Verified, shareable certificate',
                    'Downloadable slides, labs & cheat-sheets',
                    '1:1 mentor support & project reviews',
                    'Priority support (within 24h)',
                ],
                'razorpay_plan_id': 'plan_TB6tXnLRr0s3pL',
                'updated_at': now,
            },
        ],
    )


def downgrade() -> None:
    op.drop_table('subscription_plan_definitions')
