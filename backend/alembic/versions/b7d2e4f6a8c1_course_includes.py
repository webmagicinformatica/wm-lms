"""courses.includes (extra "This course includes" bullets); "Notify me"
confirmation email template

Revision ID: b7d2e4f6a8c1
Revises: a3c5e7f9b1d4
Create Date: 2026-11-22
"""

import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "b7d2e4f6a8c1"
down_revision = "a3c5e7f9b1d4"
branch_labels = None
depends_on = None


WAITLIST_JOINED_BODY = (
    "<h1>You're on the list, {{user_name}}!</h1>"
    "<p>Thanks for your interest in <strong>{{course_title}}</strong>. It isn't live yet, and you'll be among the "
    "first to know: we'll email you the moment it launches, and send a notification to your browser if you "
    "allowed them.</p>"
    "<p><a class=\"btn\" href=\"{{course_url}}\">See what the course covers</a></p>"
    "<p>Know someone who'd like it too? Forward them this email or share the course link.</p>"
    "<p class=\"small\">You're getting this because you pressed \u201cNotify me\u201d on WebMagic Informatica.</p>"
)


def upgrade() -> None:
    op.add_column("courses", sa.Column("includes", sa.JSON(), nullable=False, server_default="[]"))
    email_triggers = sa.table(
        "email_triggers",
        sa.column("id", sa.Uuid()),
        sa.column("key", sa.String()),
        sa.column("label", sa.String()),
        sa.column("description", sa.Text()),
        sa.column("is_enabled", sa.Boolean()),
        sa.column("subject", sa.String()),
        sa.column("body_html", sa.Text()),
        sa.column("updated_at", sa.DateTime(timezone=True)),
    )
    exists = op.get_bind().execute(sa.text("SELECT 1 FROM email_triggers WHERE key = 'course_waitlist_joined'")).first()
    if not exists:
        op.bulk_insert(
            email_triggers,
            [
                {
                    "id": uuid.uuid4(),
                    "key": "course_waitlist_joined",
                    "label": "Notify me: confirmation",
                    "description": "Sent right after someone presses “Notify me” on a coming-soon course.",
                    "is_enabled": True,
                    "subject": "You're on the list: {{course_title}}",
                    "body_html": WAITLIST_JOINED_BODY,
                    "updated_at": datetime.now(timezone.utc),
                }
            ],
        )


def downgrade() -> None:
    op.execute("DELETE FROM email_triggers WHERE key = 'course_waitlist_joined'")
    op.drop_column("courses", "includes")
