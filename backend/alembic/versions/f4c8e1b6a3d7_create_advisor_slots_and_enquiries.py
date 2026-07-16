"""create advisor slots and enquiries (Talk to Advisor)

Revision ID: f4c8e1b6a3d7
Revises: b7e2c5a9f3d1
Create Date: 2026-07-15 00:00:00.000000

Adds AdvisorSlot (a bookable time window an admin opens up for a prospect
to talk to an admissions advisor -- mirrors InstructorSlot's fixed
30-minute, single-use design but with no per-advisor login account) and
AdvisorEnquiry (the prospect's contact details + booking, public/
unauthenticated). Also seeds the two new email triggers the booking
endpoint fires -- advisor_enquiry_received (internal notification) and
advisor_enquiry_confirmed (visitor confirmation) -- editable at
/admin/mail/triggers, same as contact_form_received.
"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'f4c8e1b6a3d7'
down_revision: Union[str, Sequence[str], None] = 'b7e2c5a9f3d1'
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
    advisor_slot_status = sa.Enum('OPEN', 'BOOKED', name='advisor_slot_status')
    advisor_enquiry_status = sa.Enum('PENDING', 'CONTACTED', 'CLOSED', name='advisor_enquiry_status')

    op.create_table(
        'advisor_slots',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('starts_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('ends_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('status', advisor_slot_status, nullable=False),
        sa.Column('advisor_name', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'advisor_enquiries',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('slot_id', sa.Uuid(), nullable=True),
        sa.Column('user_id', sa.Uuid(), nullable=True),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('phone', sa.String(length=32), nullable=False),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('status', advisor_enquiry_status, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['slot_id'], ['advisor_slots.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    now = datetime.now(timezone.utc)

    op.bulk_insert(
        email_triggers_table,
        [
            {
                'id': uuid.uuid4(),
                'key': 'advisor_enquiry_received',
                'label': 'Talk to Advisor enquiry received',
                'description': "Internal notification sent to the site's notify address when someone books a Talk to Advisor time slot.",
                'is_enabled': True,
                'subject': 'New Talk to Advisor booking from {{name}}',
                'body_html': '<p>New advisor callback booking:</p><ul><li><strong>Name:</strong> {{name}}</li><li><strong>Email:</strong> {{email}}</li><li><strong>Phone:</strong> {{phone}}</li><li><strong>Slot:</strong> {{slot_time}}</li></ul><p>{{message}}</p>',
                'updated_at': now,
            },
            {
                'id': uuid.uuid4(),
                'key': 'advisor_enquiry_confirmed',
                'label': 'Talk to Advisor booking confirmed',
                'description': 'Sent to the visitor confirming their booked Talk to Advisor time slot.',
                'is_enabled': True,
                'subject': "You're booked to talk to an advisor",
                'body_html': '<p>Hi {{name}},</p><p>Thanks for booking a time to talk with our admissions team. We&rsquo;ll call you at:</p><p><strong>{{slot_time}}</strong></p><p>See you then!</p>',
                'updated_at': now,
            },
        ],
    )


def downgrade() -> None:
    op.execute(
        "DELETE FROM email_triggers WHERE key IN ('advisor_enquiry_received', 'advisor_enquiry_confirmed')"
    )
    op.drop_table('advisor_enquiries')
    op.drop_table('advisor_slots')
    sa.Enum(name='advisor_enquiry_status').drop(op.get_bind())
    sa.Enum(name='advisor_slot_status').drop(op.get_bind())
