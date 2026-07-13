"""add google contacts sync tables

Adds `google_contacts_settings` (single admin-connected OAuth account),
`google_contacts_oauth_states` (single-use CSRF tokens for the connect
flow), `google_contact_links` (local email/phone -> Google resourceName
dedup index), and `google_contact_sync_logs` (append-only send-attempt
history) backing the new /admin/google-contacts feature.

Revision ID: 53597256a60a
Revises: d7f2a9c4e6b8
Create Date: 2026-07-13 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '53597256a60a'
down_revision: Union[str, Sequence[str], None] = 'd7f2a9c4e6b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'google_contacts_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('connected_email', sa.String(length=255), nullable=False),
        sa.Column('encrypted_refresh_token', sa.Text(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'google_contacts_oauth_states',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('state', sa.String(length=64), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('state'),
    )
    op.create_index(
        op.f('ix_google_contacts_oauth_states_state'), 'google_contacts_oauth_states', ['state']
    )

    op.create_table(
        'google_contact_links',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('phone', sa.String(length=32), nullable=True),
        sa.Column('resource_name', sa.String(length=255), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_google_contact_links_email'), 'google_contact_links', ['email'])
    op.create_index(op.f('ix_google_contact_links_phone'), 'google_contact_links', ['phone'])

    op.create_table(
        'google_contact_sync_logs',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('source', sa.String(length=64), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('phone', sa.String(length=32), nullable=True),
        sa.Column(
            'status',
            sa.Enum('SENT', 'FAILED', name='google_contact_sync_status'),
            nullable=False,
        ),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        op.f('ix_google_contact_sync_logs_source'), 'google_contact_sync_logs', ['source']
    )
    op.create_index(
        op.f('ix_google_contact_sync_logs_created_at'), 'google_contact_sync_logs', ['created_at']
    )


def downgrade() -> None:
    op.drop_index(op.f('ix_google_contact_sync_logs_created_at'), table_name='google_contact_sync_logs')
    op.drop_index(op.f('ix_google_contact_sync_logs_source'), table_name='google_contact_sync_logs')
    op.drop_table('google_contact_sync_logs')
    sa.Enum(name='google_contact_sync_status').drop(op.get_bind(), checkfirst=True)

    op.drop_index(op.f('ix_google_contact_links_phone'), table_name='google_contact_links')
    op.drop_index(op.f('ix_google_contact_links_email'), table_name='google_contact_links')
    op.drop_table('google_contact_links')

    op.drop_index(
        op.f('ix_google_contacts_oauth_states_state'), table_name='google_contacts_oauth_states'
    )
    op.drop_table('google_contacts_oauth_states')

    op.drop_table('google_contacts_settings')
