"""add email/mail settings

Adds the `smtp_settings` (single admin-editable outbound mail server config),
`email_triggers` (one row per app event that can send an email, each with
its own enable toggle + editable subject/body), and `email_logs` (append-
only send-attempt history) tables backing the new /admin/mail feature.

Revision ID: a3f7c1e9b4d6
Revises: f1a2b3c4d5e6
Create Date: 2026-07-11 00:00:00.000000

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a3f7c1e9b4d6'
down_revision: Union[str, Sequence[str], None] = 'f1a2b3c4d5e6'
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

smtp_settings_table = sa.table(
    'smtp_settings',
    sa.column('id', sa.Uuid()),
    sa.column('provider', sa.Enum('GMAIL', 'SENDGRID', 'SES', 'CUSTOM', name='smtp_provider')),
    sa.column('host', sa.String()),
    sa.column('port', sa.Integer()),
    sa.column('username', sa.String()),
    sa.column('encrypted_password', sa.Text()),
    sa.column('encryption', sa.Enum('NONE', 'SSL', 'STARTTLS', name='smtp_encryption')),
    sa.column('from_email', sa.String()),
    sa.column('from_name', sa.String()),
    sa.column('notify_email', sa.String()),
    sa.column('is_active', sa.Boolean()),
    sa.column('updated_at', sa.DateTime(timezone=True)),
)


def upgrade() -> None:
    op.create_table(
        'smtp_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column(
            'provider',
            sa.Enum('GMAIL', 'SENDGRID', 'SES', 'CUSTOM', name='smtp_provider'),
            nullable=False,
        ),
        sa.Column('host', sa.String(length=255), nullable=False),
        sa.Column('port', sa.Integer(), nullable=False),
        sa.Column('username', sa.String(length=255), nullable=False),
        sa.Column('encrypted_password', sa.Text(), nullable=False),
        sa.Column(
            'encryption',
            sa.Enum('NONE', 'SSL', 'STARTTLS', name='smtp_encryption'),
            nullable=False,
        ),
        sa.Column('from_email', sa.String(length=255), nullable=False),
        sa.Column('from_name', sa.String(length=255), nullable=False),
        sa.Column('notify_email', sa.String(length=255), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'email_triggers',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('key', sa.String(length=64), nullable=False),
        sa.Column('label', sa.String(length=150), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('is_enabled', sa.Boolean(), nullable=False),
        sa.Column('subject', sa.String(length=255), nullable=False),
        sa.Column('body_html', sa.Text(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('key'),
    )
    op.create_index(op.f('ix_email_triggers_key'), 'email_triggers', ['key'])

    op.create_table(
        'email_logs',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('trigger_key', sa.String(length=64), nullable=False),
        sa.Column('recipient', sa.String(length=255), nullable=False),
        sa.Column('subject', sa.String(length=255), nullable=False),
        sa.Column('status', sa.Enum('SENT', 'FAILED', name='email_log_status'), nullable=False),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_email_logs_trigger_key'), 'email_logs', ['trigger_key'])
    op.create_index(op.f('ix_email_logs_created_at'), 'email_logs', ['created_at'])

    now = datetime.now(timezone.utc)

    op.bulk_insert(
        smtp_settings_table,
        [
            {
                'id': uuid.uuid4(),
                'provider': 'CUSTOM',
                'host': '',
                'port': 587,
                'username': '',
                'encrypted_password': '',
                'encryption': 'STARTTLS',
                'from_email': '',
                'from_name': 'WebMagic Informatica',
                'notify_email': '',
                'is_active': False,
                'updated_at': now,
            },
        ],
    )

    op.bulk_insert(
        email_triggers_table,
        [
            {
                'id': uuid.uuid4(),
                'key': 'user_welcome',
                'label': 'Welcome email',
                'description': 'Sent when a new account is created (email/password signup or first Google sign-in).',
                'is_enabled': True,
                'subject': 'Welcome to WebMagic Informatica, {{user_name}}!',
                'body_html': '<p>Hi {{user_name}},</p><p>Welcome to WebMagic Informatica! Your account ({{user_email}}) is ready — you can now browse the course catalog and get started.</p><p>See you inside,<br>The WebMagic Informatica Team</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'purchase_confirmation',
                'label': 'Purchase confirmation',
                'description': 'Sent when an order (course or classroom) is successfully paid for, including free enrollments.',
                'is_enabled': True,
                'subject': 'Your purchase is confirmed: {{item_title}}',
                'body_html': '<p>Hi {{user_name}},</p><p>Thanks for your purchase! Here are the details:</p><ul><li><strong>Item:</strong> {{item_title}}</li><li><strong>Amount:</strong> {{currency}} {{amount}}</li><li><strong>Order ID:</strong> {{order_id}}</li></ul><p>You now have full access — happy learning!</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'subscription_started',
                'label': 'Subscription started',
                'description': 'Sent when a paid subscription is verified/activated or a free trial is started.',
                'is_enabled': True,
                'subject': 'Your {{plan_name}} subscription is active',
                'body_html': '<p>Hi {{user_name}},</p><p>Your <strong>{{plan_name}}</strong> subscription ({{currency}} {{amount}}) is now active. You have full access to the course catalog.</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'subscription_cancelled',
                'label': 'Subscription cancelled',
                'description': 'Sent when a subscription is cancelled, either by the student or by the payment provider.',
                'is_enabled': True,
                'subject': 'Your {{plan_name}} subscription has been cancelled',
                'body_html': '<p>Hi {{user_name}},</p><p>Your <strong>{{plan_name}}</strong> subscription has been cancelled. You will keep access until the end of the current billing period.</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'enrollment_confirmation',
                'label': 'Enrollment confirmation',
                'description': 'Sent when an admin manually enrolls a student in a course (not part of a purchase, which sends Purchase confirmation instead).',
                'is_enabled': True,
                'subject': "You've been enrolled in {{course_title}}",
                'body_html': '<p>Hi {{user_name}},</p><p>You have been enrolled in <strong>{{course_title}}</strong>. You can start learning right away from your dashboard.</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'contact_form_received',
                'label': 'Contact form received',
                'description': 'Internal notification sent to the site’s notify address when someone submits the public contact form.',
                'is_enabled': True,
                'subject': 'New contact form submission from {{sender_name}}',
                'body_html': '<p>New message from the contact form:</p><ul><li><strong>Name:</strong> {{sender_name}}</li><li><strong>Email:</strong> {{sender_email}}</li></ul><p>{{message}}</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'certificate_issued',
                'label': 'Certificate issued',
                'description': 'Sent when a course or program completion certificate is issued.',
                'is_enabled': True,
                'subject': 'Your certificate for {{title}} is ready',
                'body_html': '<p>Hi {{user_name}},</p><p>Congratulations! Your certificate for <strong>{{title}}</strong> has been issued.</p><ul><li><strong>Certificate No.:</strong> {{certificate_number}}</li><li><strong>Verify at:</strong> {{verify_url}}</li></ul>',
                'updated_at': now,
            },
        ],
    )


def downgrade() -> None:
    op.drop_table('email_logs')
    op.drop_index(op.f('ix_email_triggers_key'), table_name='email_triggers')
    op.drop_table('email_triggers')
    op.drop_table('smtp_settings')
    sa.Enum(name='smtp_provider').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='smtp_encryption').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='email_log_status').drop(op.get_bind(), checkfirst=True)
