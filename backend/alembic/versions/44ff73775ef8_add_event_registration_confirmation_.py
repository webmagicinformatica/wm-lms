"""add event registration confirmation email trigger

Seeds the `event_registration_confirmation` row into `email_triggers` so
register_for_event (api/routes/events.py) can send a confirmation email to
the registrant, following the same trigger_email pattern as
purchase_confirmation / enrollment_confirmation.

Revision ID: 44ff73775ef8
Revises: a1c8e4f9b3d7
Create Date: 2026-07-13 00:00:00.000000

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '44ff73775ef8'
down_revision: Union[str, Sequence[str], None] = 'a1c8e4f9b3d7'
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
    now = datetime.now(timezone.utc)

    op.bulk_insert(
        email_triggers_table,
        [
            {
                'id': uuid.uuid4(),
                'key': 'event_registration_confirmation',
                'label': 'Event registration confirmation',
                'description': 'Sent to the registrant when they sign up for a public event (demo lecture / batch announcement).',
                'is_enabled': True,
                'subject': "You're registered for {{event_title}}",
                'body_html': '<p>Hi {{user_name}},</p><p>You are confirmed for <strong>{{event_title}}</strong> on {{event_starts_at}}.</p><p>{{meeting_url}}</p>',
                'updated_at': now,
            },
        ],
    )


def downgrade() -> None:
    op.execute(
        email_triggers_table.delete().where(
            email_triggers_table.c.key == 'event_registration_confirmation'
        )
    )
