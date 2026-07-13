"""rename learning path kind topic to technology

Revision ID: 4625511c0f3b
Revises: 4127b324a85e
Create Date: 2026-07-12 12:49:47.174438

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '4625511c0f3b'
down_revision: Union[str, Sequence[str], None] = '4127b324a85e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE learning_path_kind RENAME VALUE 'TOPIC' TO 'TECHNOLOGY'")


def downgrade() -> None:
    op.execute("ALTER TYPE learning_path_kind RENAME VALUE 'TECHNOLOGY' TO 'TOPIC'")
