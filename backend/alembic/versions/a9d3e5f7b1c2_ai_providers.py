"""ai_providers: admin-managed AI model connections (Anthropic or any
OpenAI-compatible provider); assistant_messages.provider_name

Revision ID: a9d3e5f7b1c2
Revises: f8c4a1e7b3d5
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "a9d3e5f7b1c2"
down_revision = "f8c4a1e7b3d5"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "ai_providers",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("kind", sa.String(32), nullable=False),
        sa.Column("base_url", sa.String(512), nullable=True),
        sa.Column("model", sa.String(200), nullable=False),
        sa.Column("encrypted_api_key", sa.String(2048), nullable=True),
        sa.Column("key_hint", sa.String(8), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.add_column("assistant_messages", sa.Column("provider_name", sa.String(200), nullable=True))


def downgrade() -> None:
    op.drop_column("assistant_messages", "provider_name")
    op.drop_table("ai_providers")
