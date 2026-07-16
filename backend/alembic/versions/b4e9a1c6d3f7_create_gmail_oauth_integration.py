"""create Gmail OAuth send integration

Revision ID: b4e9a1c6d3f7
Revises: e1a4c7f9b2d6
Create Date: 2026-07-16 12:00:00.000000

Adds the gmail_oauth_settings / gmail_oauth_states pair (mirrors the Google
Calendar integration, admin-managed at /admin/gmail) so an admin can connect
a real Gmail account via OAuth and send all app emails through the Gmail API
instead of raw SMTP credentials. app.services.mailer prefers this channel
over SmtpSettings when connected + active; send outcomes still land in the
existing email_logs table, so no new logs table is needed here.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b4e9a1c6d3f7'
down_revision: Union[str, Sequence[str], None] = 'e1a4c7f9b2d6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'gmail_oauth_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('connected_email', sa.String(length=255), nullable=False),
        sa.Column('encrypted_refresh_token', sa.Text(), nullable=False),
        sa.Column('from_name', sa.String(length=255), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'gmail_oauth_states',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('state', sa.String(length=64), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('state'),
    )
    op.create_index(op.f('ix_gmail_oauth_states_state'), 'gmail_oauth_states', ['state'])


def downgrade() -> None:
    op.drop_index(op.f('ix_gmail_oauth_states_state'), table_name='gmail_oauth_states')
    op.drop_table('gmail_oauth_states')
    op.drop_table('gmail_oauth_settings')
