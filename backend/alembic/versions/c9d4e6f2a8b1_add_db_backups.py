"""add db backups

Adds the `backup_settings` (single admin-editable schedule config, mirrors
smtp_settings) and `db_backups` (append-only log of manual/scheduled backup
attempts, pointing at the pg_dump file in Azure Blob Storage) tables backing
the new /admin/backups feature.

Revision ID: c9d4e6f2a8b1
Revises: b7c2d4e9f1a3
Create Date: 2026-07-14 00:00:00.000000

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c9d4e6f2a8b1'
down_revision: Union[str, Sequence[str], None] = 'b7c2d4e9f1a3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


backup_settings_table = sa.table(
    'backup_settings',
    sa.column('id', sa.Uuid()),
    sa.column('is_enabled', sa.Boolean()),
    sa.column('frequency', sa.Enum('DAILY', 'WEEKLY', 'MONTHLY', name='backup_frequency')),
    sa.column('hour_utc', sa.Integer()),
    sa.column('retention_count', sa.Integer()),
    sa.column('updated_at', sa.DateTime(timezone=True)),
)


def upgrade() -> None:
    op.create_table(
        'backup_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('is_enabled', sa.Boolean(), nullable=False),
        sa.Column(
            'frequency',
            sa.Enum('DAILY', 'WEEKLY', 'MONTHLY', name='backup_frequency'),
            nullable=False,
        ),
        sa.Column('hour_utc', sa.Integer(), nullable=False),
        sa.Column('retention_count', sa.Integer(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'db_backups',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column(
            'status',
            sa.Enum('RUNNING', 'SUCCESS', 'FAILED', name='db_backup_status'),
            nullable=False,
        ),
        sa.Column(
            'trigger',
            sa.Enum('MANUAL', 'SCHEDULED', name='db_backup_trigger'),
            nullable=False,
        ),
        sa.Column('blob_name', sa.String(length=255), nullable=True),
        sa.Column('size_bytes', sa.BigInteger(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('finished_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_db_backups_started_at'), 'db_backups', ['started_at'])

    op.bulk_insert(
        backup_settings_table,
        [
            {
                'id': uuid.uuid4(),
                'is_enabled': False,
                'frequency': 'DAILY',
                'hour_utc': 2,
                'retention_count': 7,
                'updated_at': datetime.now(timezone.utc),
            },
        ],
    )


def downgrade() -> None:
    op.drop_index(op.f('ix_db_backups_started_at'), table_name='db_backups')
    op.drop_table('db_backups')
    op.drop_table('backup_settings')
    sa.Enum(name='db_backup_status').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='db_backup_trigger').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='backup_frequency').drop(op.get_bind(), checkfirst=True)
