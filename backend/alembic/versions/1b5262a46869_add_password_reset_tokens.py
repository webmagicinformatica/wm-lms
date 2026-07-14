"""add password_reset_tokens table + password email triggers

Adds `password_reset_tokens` (one-time, hashed tokens backing the public
forgot-password flow) and two new email_triggers rows: `password_reset_requested`
(carries the reset link) and `password_changed` (confirmation sent after a
password is changed via self-service reset, the dashboard "change password"
form, or an admin-initiated reset).

Revision ID: 1b5262a46869
Revises: c9d4e6f2a8b1
Create Date: 2026-07-14 00:00:00.000000

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '1b5262a46869'
down_revision: Union[str, Sequence[str], None] = 'c9d4e6f2a8b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


email_triggers_table = sa.table(
    'email_triggers',
    sa.column('id', sa.Uuid()),
    sa.column('key', sa.String()),
    sa.column('label', sa.String()),
    sa.column('description', sa.Text()),
    sa.column('is_enabled', sa.Boolean()),
    sa.column('subject', sa.String()),
    sa.column('body_html', sa.Text()),
    sa.column('updated_at', sa.DateTime(timezone=True)),
)


def upgrade() -> None:
    op.create_table(
        'password_reset_tokens',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('token_hash', sa.String(length=64), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('used_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('token_hash'),
    )
    op.create_index(
        op.f('ix_password_reset_tokens_user_id'), 'password_reset_tokens', ['user_id']
    )
    op.create_index(
        op.f('ix_password_reset_tokens_token_hash'), 'password_reset_tokens', ['token_hash']
    )

    now = datetime.now(timezone.utc)

    op.bulk_insert(
        email_triggers_table,
        [
            {
                'id': uuid.uuid4(),
                'key': 'password_reset_requested',
                'label': 'Password reset requested',
                'description': 'Sent when a "forgot password" request is made, with a time-limited link to set a new password.',
                'is_enabled': True,
                'subject': 'Reset your WebMagic Informatica password',
                'body_html': '<p>Hi {{user_name}},</p><p>We received a request to reset your password. Click the link below to choose a new one — this link expires in 30 minutes and can only be used once.</p><p><a href="{{reset_url}}">{{reset_url}}</a></p><p>If you didn’t request this, you can safely ignore this email.</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'password_changed',
                'label': 'Password changed',
                'description': 'Confirmation sent after an account’s password is changed (self-service reset, dashboard change, or an admin reset).',
                'is_enabled': True,
                'subject': 'Your WebMagic Informatica password was changed',
                'body_html': '<p>Hi {{user_name}},</p><p>This is a confirmation that your account password was just changed. If you made this change, no action is needed.</p><p>If you didn’t make this change, please contact us immediately.</p>',
                'updated_at': now,
            },
        ],
    )


def downgrade() -> None:
    op.execute(
        "DELETE FROM email_triggers WHERE key IN ('password_reset_requested', 'password_changed')"
    )
    op.drop_index(op.f('ix_password_reset_tokens_token_hash'), table_name='password_reset_tokens')
    op.drop_index(op.f('ix_password_reset_tokens_user_id'), table_name='password_reset_tokens')
    op.drop_table('password_reset_tokens')
