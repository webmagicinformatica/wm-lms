"""acs_email_settings: Azure Communication Services Email settings made in
admin (endpoint, sender, managed identity or encrypted access key)

Revision ID: e3a7c9d1f5b2
Revises: d1e5f8a2b3c4
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "e3a7c9d1f5b2"
down_revision = "d1e5f8a2b3c4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "acs_email_settings",
        sa.Column("id", sa.Uuid(), primary_key=True),
        # One row only: always TRUE, unique, and checked.
        sa.Column("singleton", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("endpoint", sa.String(255), nullable=False, server_default=""),
        sa.Column("sender", sa.String(255), nullable=False, server_default=""),
        sa.Column("auth_mode", sa.String(32), nullable=False, server_default="managed_identity"),
        sa.Column("encrypted_access_key", sa.Text(), nullable=True),
        sa.Column("key_hint", sa.String(8), nullable=True),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("updated_by_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("singleton", name="uq_acs_email_settings_singleton"),
        sa.CheckConstraint("singleton", name="ck_acs_email_settings_singleton"),
    )


def downgrade() -> None:
    op.drop_table("acs_email_settings")
