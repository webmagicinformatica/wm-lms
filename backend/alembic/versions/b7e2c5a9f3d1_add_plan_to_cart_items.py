"""add plan to cart_items

Revision ID: b7e2c5a9f3d1
Revises: a4d6f9c2b8e1
Create Date: 2026-07-12 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'b7e2c5a9f3d1'
down_revision: Union[str, Sequence[str], None] = 'a4d6f9c2b8e1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'cart_items',
        sa.Column('plan', postgresql.ENUM(name='subscription_plan', create_type=False), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('cart_items', 'plan')
