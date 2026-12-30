"""Website traffic: label visits as person or bot (TR-01).

Adds site_visitors.kind and site_page_views.kind ("person" or "bot"). Existing
rows become "person" (bots that named themselves were never stored). The page
view key becomes (day, path, kind) so people and bots are counted apart.

Revision ID: 2aaf6cab82e5
Revises: e5c2a8f4b7d1
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "2aaf6cab82e5"
down_revision: Union[str, Sequence[str], None] = "e5c2a8f4b7d1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "site_visitors",
        sa.Column("kind", sa.String(length=10), nullable=False, server_default="person"),
    )
    op.add_column(
        "site_page_views",
        sa.Column("kind", sa.String(length=10), nullable=False, server_default="person"),
    )
    op.drop_constraint("site_page_views_pkey", "site_page_views", type_="primary")
    op.create_primary_key("site_page_views_pkey", "site_page_views", ["day", "path", "kind"])


def downgrade() -> None:
    # Bot rows have no place in the old shape: drop them, then restore the key.
    op.execute("DELETE FROM site_page_views WHERE kind <> 'person'")
    op.execute("DELETE FROM site_visitors WHERE kind <> 'person'")
    op.drop_constraint("site_page_views_pkey", "site_page_views", type_="primary")
    op.create_primary_key("site_page_views_pkey", "site_page_views", ["day", "path"])
    op.drop_column("site_page_views", "kind")
    op.drop_column("site_visitors", "kind")
