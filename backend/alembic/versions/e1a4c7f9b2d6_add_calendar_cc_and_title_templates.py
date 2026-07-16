"""add calendar invite CC email and title templates

Revision ID: e1a4c7f9b2d6
Revises: c9f4a2e7b5d1
Create Date: 2026-07-16 12:00:00.000000

Adds admin-configurable cc_email/instructor_event_title/advisor_event_title
to google_calendar_settings (edited at /admin/google-calendar), and a
per-instructor calendar_cc_email on users (edited at /instructor/office-hours
or /admin/office-hours) -- so both admin and instructor can add an extra
attendee to the Meet calendar invites, and admin can customize the invite
title, for Office Hours and Talk to Advisor bookings.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e1a4c7f9b2d6'
down_revision: Union[str, Sequence[str], None] = 'c9f4a2e7b5d1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('google_calendar_settings', sa.Column('cc_email', sa.String(length=255), nullable=True))
    op.add_column(
        'google_calendar_settings',
        sa.Column(
            'instructor_event_title',
            sa.String(length=500),
            nullable=False,
            server_default='1:1 session with {{instructor_name}}',
        ),
    )
    op.alter_column('google_calendar_settings', 'instructor_event_title', server_default=None)

    op.add_column(
        'google_calendar_settings',
        sa.Column(
            'advisor_event_title', sa.String(length=500), nullable=False, server_default='Advisor call with {{name}}'
        ),
    )
    op.alter_column('google_calendar_settings', 'advisor_event_title', server_default=None)

    op.add_column('users', sa.Column('calendar_cc_email', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'calendar_cc_email')
    op.drop_column('google_calendar_settings', 'advisor_event_title')
    op.drop_column('google_calendar_settings', 'instructor_event_title')
    op.drop_column('google_calendar_settings', 'cc_email')
