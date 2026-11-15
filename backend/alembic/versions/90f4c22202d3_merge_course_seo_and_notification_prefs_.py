"""merge course seo and notification prefs heads

Revision ID: 90f4c22202d3
Revises: a3d9e7c1f5b2, d3f7b2a9c5e1
Create Date: 2026-11-15 20:47:12.256396

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '90f4c22202d3'
down_revision: Union[str, Sequence[str], None] = ('a3d9e7c1f5b2', 'd3f7b2a9c5e1')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
