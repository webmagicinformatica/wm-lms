"""Error alerts (P6-08): fingerprint + alert time on app_error_logs, alert email trigger

- app_error_logs.fingerprint: a short hash of exception type + place (route or
  background source) + top app frame, so errors of the same *kind* group
  together (app/services/error_log.py).
- app_error_logs.alerted_at: set on the row that caused an alert email; the
  next email for the same fingerprint waits 24 hours.
- One editable email trigger, server_error_alert, sent to the notify address.
  Added only when the key is missing.

Revision ID: a6e2f8c4d0b1
Revises: f1c5a7d3e9b2
Create Date: 2026-11-30
"""

import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "a6e2f8c4d0b1"
down_revision = "f1c5a7d3e9b2"
branch_labels = None
depends_on = None

TRIGGER = {
    "key": "server_error_alert",
    "label": "Admin: server error alert",
    "description": (
        "Sent to the notify address the first time a new kind of server error is logged (same error type, same "
        "place and same function in the code count as one kind), then at most once a day per kind while it keeps "
        "happening. Variables: {{error_type}} (e.g. KeyError), {{place}} (e.g. GET /api/courses/{id} or "
        "daily_report_loop), {{code_location}} (file and function where it was raised), {{message}} (first "
        "line, with query values, email addresses and phone numbers hidden; not in the default email), {{first_seen}} and {{last_seen}} (India time), {{count}} (how many times it has been "
        "logged), {{errors_url}} (Admin → Error log)."
    ),
    "subject": "Server error: {{error_type}} in {{place}}",
    "body_html": (
        "<h1>Server error alert</h1>"
        "<p>The site logged an error it hasn't emailed you about in the last 24 hours.</p>"
        "<p><strong>Error:</strong> {{error_type}}<br>"
        "<strong>Where:</strong> {{place}}<br>"
        "<strong>Code:</strong> {{code_location}}<br>"
        "<strong>First seen:</strong> {{first_seen}}<br>"
        "<strong>Last seen:</strong> {{last_seen}}<br>"
        "<strong>Times logged:</strong> {{count}}</p>"
        "<p>The full error message is in the error log.</p>"
        '<a class="btn" href="{{errors_url}}">Open the error log</a>'
        '<p class="small">You get at most one email a day for each kind of error. Change or switch off this '
        "email in Admin → Email triggers.</p>"
    ),
}


def upgrade() -> None:
    op.add_column("app_error_logs", sa.Column("fingerprint", sa.String(40), nullable=True))
    op.add_column("app_error_logs", sa.Column("alerted_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index("ix_app_error_logs_fingerprint", "app_error_logs", ["fingerprint", "created_at"])

    conn = op.get_bind()
    exists = conn.scalar(sa.text("SELECT 1 FROM email_triggers WHERE key = :key"), {"key": TRIGGER["key"]})
    if not exists:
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
        op.bulk_insert(
            email_triggers,
            [{"id": uuid.uuid4(), "is_enabled": True, "updated_at": datetime.now(timezone.utc), **TRIGGER}],
        )


def downgrade() -> None:
    op.execute(sa.text("DELETE FROM email_triggers WHERE key = :key").bindparams(key=TRIGGER["key"]))
    op.drop_index("ix_app_error_logs_fingerprint", "app_error_logs")
    op.drop_column("app_error_logs", "alerted_at")
    op.drop_column("app_error_logs", "fingerprint")
