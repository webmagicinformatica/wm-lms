"""site_features: courses_visible, signups_enabled, emails_enabled (P6-22..24)

Revision ID: c4e8a2d6f0b3
Revises: b7d3f9a1c5e8
Create Date: 2026-12-11
"""

import sqlalchemy as sa
from alembic import op

revision = "c4e8a2d6f0b3"
down_revision = "b7d3f9a1c5e8"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for name in ("courses_visible", "signups_enabled", "emails_enabled"):
        op.add_column("site_features", sa.Column(name, sa.Boolean(), nullable=False, server_default=sa.true()))


def downgrade() -> None:
    for name in ("emails_enabled", "signups_enabled", "courses_visible"):
        op.drop_column("site_features", name)
