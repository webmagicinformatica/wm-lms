"""referrals: users.referral_code / referred_by_id, orders.referral_credit

Revision ID: e6a2b8d4f0c3
Revises: d5f1a7c3e9b2
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "e6a2b8d4f0c3"
down_revision = "d5f1a7c3e9b2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("referral_code", sa.String(16), nullable=True))
    op.create_index("ix_users_referral_code", "users", ["referral_code"], unique=True)
    op.add_column(
        "users",
        sa.Column("referred_by_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
    )
    op.create_index("ix_users_referred_by_id", "users", ["referred_by_id"])
    op.add_column("orders", sa.Column("referral_credit", sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    op.drop_column("orders", "referral_credit")
    op.drop_index("ix_users_referred_by_id", "users")
    op.drop_column("users", "referred_by_id")
    op.drop_index("ix_users_referral_code", "users")
    op.drop_column("users", "referral_code")
