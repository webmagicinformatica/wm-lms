"""Tool logos readable in both themes (UI-02).

Adds tools.icon_tone ("dark", "light" or "ok") and tools.icon_tone_url (the logo URL the tone was measured for).
Both start empty; the backend's background sweep measures every logo within minutes of the deploy.

Revision ID: e5c2a8f4b7d1
Revises: e9b4c2d7a1f6
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "e5c2a8f4b7d1"
down_revision: Union[str, Sequence[str], None] = "e9b4c2d7a1f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("tools", sa.Column("icon_tone", sa.String(length=10), nullable=True))
    op.add_column("tools", sa.Column("icon_tone_url", sa.String(length=1024), nullable=True))


def downgrade() -> None:
    op.drop_column("tools", "icon_tone_url")
    op.drop_column("tools", "icon_tone")
