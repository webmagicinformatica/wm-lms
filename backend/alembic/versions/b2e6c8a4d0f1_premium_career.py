"""premium career: site_features premium switch and prices; orders.premium_days

Revision ID: b2e6c8a4d0f1
Revises: a9d3e5f7b1c2
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "b2e6c8a4d0f1"
down_revision = "a9d3e5f7b1c2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("site_features", sa.Column("premium_enabled", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("site_features", sa.Column("premium_monthly_price", sa.Numeric(10, 2), nullable=False, server_default="399"))
    op.add_column("site_features", sa.Column("premium_yearly_price", sa.Numeric(10, 2), nullable=False, server_default="1999"))
    op.add_column("orders", sa.Column("premium_days", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("orders", "premium_days")
    op.drop_column("site_features", "premium_yearly_price")
    op.drop_column("site_features", "premium_monthly_price")
    op.drop_column("site_features", "premium_enabled")
