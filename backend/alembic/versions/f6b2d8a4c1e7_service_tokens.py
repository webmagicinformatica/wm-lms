"""Service tokens: machine tokens by scope (P10-11)

One row per scope (only "content" for now: wm-content loading courses through /api/content-library). Only the
sha256 of the token is stored; generating a new token replaces the row and revoking deletes it.

Revision ID: f6b2d8a4c1e7
Revises: e4a9c2f7b1d3
Create Date: 2026-12-19
"""

import sqlalchemy as sa
from alembic import op

revision = "f6b2d8a4c1e7"
down_revision = "e4a9c2f7b1d3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "service_tokens",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("scope", sa.String(32), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False),
        sa.Column("hint", sa.String(8), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_by", sa.Uuid(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("scope", name="uq_service_tokens_scope"),
        sa.UniqueConstraint("token_hash", name="uq_service_tokens_token_hash"),
    )


def downgrade() -> None:
    op.drop_table("service_tokens")
