"""create app_error_logs

Revision ID: c7e2a9f4b1d8
Revises: b4e9a1c6d3f7
Create Date: 2026-07-16 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'c7e2a9f4b1d8'
down_revision: Union[str, Sequence[str], None] = 'b4e9a1c6d3f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'app_error_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('source', sa.String(length=64), nullable=False),
        sa.Column('method', sa.String(length=10), nullable=False),
        sa.Column('path', sa.String(length=500), nullable=False),
        sa.Column('error_type', sa.String(length=255), nullable=False),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('traceback', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_app_error_logs_source', 'app_error_logs', ['source'])
    op.create_index('ix_app_error_logs_created_at', 'app_error_logs', ['created_at'])


def downgrade() -> None:
    op.drop_index('ix_app_error_logs_created_at', table_name='app_error_logs')
    op.drop_index('ix_app_error_logs_source', table_name='app_error_logs')
    op.drop_table('app_error_logs')
