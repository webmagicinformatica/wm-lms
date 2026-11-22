"""labs.simulator: optional in-browser practice (simulated terminal / AI chat)

Revision ID: a3c5e7f9b1d4
Revises: e9b3c7a1d5f2
Create Date: 2026-11-22
"""

import sqlalchemy as sa
from alembic import op

revision = "a3c5e7f9b1d4"
down_revision = "e9b3c7a1d5f2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("labs", sa.Column("simulator", sa.String(length=64), nullable=True))


def downgrade() -> None:
    op.drop_column("labs", "simulator")
