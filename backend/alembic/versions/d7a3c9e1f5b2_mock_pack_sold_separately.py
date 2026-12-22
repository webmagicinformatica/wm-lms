"""Mock-test packs sold on their own alongside Premium (MT-01).

Adds mock_test_packs.sold_separately (on by default) and, by the owner's decision of 22 Dec 2026, sets every
pack's price to ₹199. The downgrade drops the column; prices stay at ₹199 (the old ones aren't kept).

Revision ID: d7a3c9e1f5b2
Revises: b4e8f2a6c3d1
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "d7a3c9e1f5b2"
down_revision: Union[str, Sequence[str], None] = "b4e8f2a6c3d1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "mock_test_packs",
        sa.Column("sold_separately", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )
    op.execute("UPDATE mock_test_packs SET price = 199")


def downgrade() -> None:
    op.drop_column("mock_test_packs", "sold_separately")
