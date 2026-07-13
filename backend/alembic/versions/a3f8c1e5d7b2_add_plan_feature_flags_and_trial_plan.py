"""add feature_flags to subscription_plan_definitions, seed TRIAL plan

Revision ID: a3f8c1e5d7b2
Revises: f4a8c2e6b1d9
Create Date: 2026-07-10 00:00:00.000000

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'a3f8c1e5d7b2'
down_revision: Union[str, Sequence[str], None] = 'f4a8c2e6b1d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


plan_definitions_table = sa.table(
    'subscription_plan_definitions',
    sa.column('id', sa.Uuid()),
    sa.column('plan', postgresql.ENUM(name='subscription_plan', create_type=False)),
    sa.column('name', sa.String()),
    sa.column('price', sa.Numeric()),
    sa.column('currency', sa.String()),
    sa.column('features', sa.JSON()),
    sa.column('feature_flags', sa.JSON()),
    sa.column('razorpay_plan_id', sa.String()),
    sa.column('updated_at', sa.DateTime(timezone=True)),
)


def upgrade() -> None:
    op.add_column(
        'subscription_plan_definitions',
        sa.Column('feature_flags', sa.JSON(), nullable=False, server_default='{}'),
    )
    op.alter_column('subscription_plan_definitions', 'feature_flags', server_default=None)

    # Matches the feature gating already hardcoded in app/core/access.py
    # before this migration (require_premium_access() on Job Opportunities /
    # Connect with Instructor) -- moving it into admin-editable data, not
    # changing current behavior.
    op.execute(
        "UPDATE subscription_plan_definitions SET feature_flags = "
        "'{\"job_board\": false, \"instructor_connect\": false}' WHERE plan = 'STANDARD'"
    )
    op.execute(
        "UPDATE subscription_plan_definitions SET feature_flags = "
        "'{\"job_board\": true, \"instructor_connect\": true}' WHERE plan = 'PREMIUM'"
    )

    now = datetime.now(timezone.utc)
    op.bulk_insert(
        plan_definitions_table,
        [
            {
                'id': uuid.uuid4(),
                'plan': 'TRIAL',
                'name': '7-Day Free Trial',
                'price': 0,
                'currency': 'INR',
                'features': [
                    'Full access to every course in the catalog',
                    'Course completion certificate',
                    '7 days, no credit card required',
                ],
                # Standard-equivalent -- no Premium-only perks given away for
                # free; admins can flip these on for TRIAL later from
                # /admin/subscription-plans if they want a richer trial.
                'feature_flags': {'job_board': False, 'instructor_connect': False},
                # No Razorpay plan needed -- it's free, no recurring billing.
                'razorpay_plan_id': None,
                'updated_at': now,
            },
        ],
    )


def downgrade() -> None:
    op.execute("DELETE FROM subscription_plan_definitions WHERE plan = 'TRIAL'")
    op.drop_column('subscription_plan_definitions', 'feature_flags')
