"""allow at most one RUNNING db backup

Revision ID: b7e2d4f1a9c3
Revises: 90f4c22202d3
Create Date: 2026-11-15 22:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b7e2d4f1a9c3'
down_revision: Union[str, Sequence[str], None] = '90f4c22202d3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Migrations run on backend start, before any new dump can begin, so a
    # RUNNING row here was interrupted by the restart. Close them all so the
    # unique index can be created.
    op.execute(
        "UPDATE db_backups SET status = 'FAILED', finished_at = now(), "
        "error_message = 'Interrupted: the server stopped before this backup finished.' "
        "WHERE status = 'RUNNING'"
    )
    op.create_index(
        'uq_db_backups_one_running',
        'db_backups',
        ['status'],
        unique=True,
        postgresql_where=sa.text("status = 'RUNNING'"),
    )


def downgrade() -> None:
    op.drop_index('uq_db_backups_one_running', table_name='db_backups')
