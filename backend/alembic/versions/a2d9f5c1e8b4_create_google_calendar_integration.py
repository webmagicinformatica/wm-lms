"""create Google Calendar integration (Meet + calendar invites)

Revision ID: a2d9f5c1e8b4
Revises: f4c8e1b6a3d7
Create Date: 2026-07-15 12:00:00.000000

Adds the google_calendar_settings / google_calendar_oauth_states /
google_calendar_sync_logs trio (mirrors the Google Contacts integration,
admin-managed at /admin/google-calendar), plus google_event_id on
instructor_slots and google_event_id/google_meet_link on advisor_enquiries
so a booking's Meet link can be stored and its calendar event cleaned up on
cancellation. Also updates the two advisor email trigger bodies to include
the new {{meet_link}} placeholder.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a2d9f5c1e8b4'
down_revision: Union[str, Sequence[str], None] = 'f4c8e1b6a3d7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    google_calendar_sync_status = sa.Enum('SENT', 'FAILED', name='google_calendar_sync_status')

    op.create_table(
        'google_calendar_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('connected_email', sa.String(length=255), nullable=False),
        sa.Column('encrypted_refresh_token', sa.Text(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'google_calendar_oauth_states',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('state', sa.String(length=64), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('state'),
    )
    op.create_index(op.f('ix_google_calendar_oauth_states_state'), 'google_calendar_oauth_states', ['state'])

    op.create_table(
        'google_calendar_sync_logs',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('source', sa.String(length=64), nullable=False),
        sa.Column('summary', sa.String(length=255), nullable=False),
        sa.Column('attendees', sa.Text(), nullable=False),
        sa.Column('status', google_calendar_sync_status, nullable=False),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_google_calendar_sync_logs_source'), 'google_calendar_sync_logs', ['source'])
    op.create_index(op.f('ix_google_calendar_sync_logs_created_at'), 'google_calendar_sync_logs', ['created_at'])

    op.add_column('instructor_slots', sa.Column('google_event_id', sa.String(length=255), nullable=True))
    op.add_column('advisor_enquiries', sa.Column('google_event_id', sa.String(length=255), nullable=True))
    op.add_column('advisor_enquiries', sa.Column('google_meet_link', sa.String(length=1024), nullable=True))

    op.execute(
        """
        UPDATE email_triggers
        SET body_html = '<p>New advisor callback booking:</p><ul><li><strong>Name:</strong> {{name}}</li><li><strong>Email:</strong> {{email}}</li><li><strong>Phone:</strong> {{phone}}</li><li><strong>Slot:</strong> {{slot_time}}</li><li><strong>Meet link:</strong> {{meet_link}}</li></ul><p>{{message}}</p>'
        WHERE key = 'advisor_enquiry_received'
        """
    )
    op.execute(
        """
        UPDATE email_triggers
        SET body_html = '<p>Hi {{name}},</p><p>Thanks for booking a time to talk with our admissions team. We&rsquo;ll call you at:</p><p><strong>{{slot_time}}</strong></p><p>Join via Google Meet: {{meet_link}}</p><p>See you then!</p>'
        WHERE key = 'advisor_enquiry_confirmed'
        """
    )


def downgrade() -> None:
    op.execute(
        """
        UPDATE email_triggers
        SET body_html = '<p>New advisor callback booking:</p><ul><li><strong>Name:</strong> {{name}}</li><li><strong>Email:</strong> {{email}}</li><li><strong>Phone:</strong> {{phone}}</li><li><strong>Slot:</strong> {{slot_time}}</li></ul><p>{{message}}</p>'
        WHERE key = 'advisor_enquiry_received'
        """
    )
    op.execute(
        """
        UPDATE email_triggers
        SET body_html = '<p>Hi {{name}},</p><p>Thanks for booking a time to talk with our admissions team. We&rsquo;ll call you at:</p><p><strong>{{slot_time}}</strong></p><p>See you then!</p>'
        WHERE key = 'advisor_enquiry_confirmed'
        """
    )

    op.drop_column('advisor_enquiries', 'google_meet_link')
    op.drop_column('advisor_enquiries', 'google_event_id')
    op.drop_column('instructor_slots', 'google_event_id')

    op.drop_index(op.f('ix_google_calendar_sync_logs_created_at'), table_name='google_calendar_sync_logs')
    op.drop_index(op.f('ix_google_calendar_sync_logs_source'), table_name='google_calendar_sync_logs')
    op.drop_table('google_calendar_sync_logs')

    op.drop_index(op.f('ix_google_calendar_oauth_states_state'), table_name='google_calendar_oauth_states')
    op.drop_table('google_calendar_oauth_states')

    op.drop_table('google_calendar_settings')
    sa.Enum(name='google_calendar_sync_status').drop(op.get_bind())
