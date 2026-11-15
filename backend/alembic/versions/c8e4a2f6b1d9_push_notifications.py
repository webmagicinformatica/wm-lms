"""push notifications: subscriptions, settings, log, activity tracking

Adds Web Push subscriptions (visitors or students), the Admin > Notifications
settings singleton (also stores the server's VAPID keys), a send log, the
users' last-activity / reminder counters, and courses.new_course_notified_at.
Courses already published are marked as announced so deploying this does not
announce the existing catalog. Also adds two email triggers: the weekly
"pick up where you left off" reminder (sent to students without push) and
the launch email for a coming-soon course's "Notify me" list.

Revision ID: c8e4a2f6b1d9
Revises: b6e2f8a1d4c9
Create Date: 2026-11-15 10:30:00.000000

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "c8e4a2f6b1d9"
down_revision: Union[str, None] = "b6e2f8a1d4c9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("last_active_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "users",
        sa.Column("inactivity_reminders_sent", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "users", sa.Column("last_inactivity_reminder_at", sa.DateTime(timezone=True), nullable=True)
    )
    # Start everyone's clock now: activity wasn't tracked before, and treating
    # "unknown" as "inactive" would remind every student on the first run.
    op.execute("UPDATE users SET last_active_at = now()")
    op.add_column("courses", sa.Column("new_course_notified_at", sa.DateTime(timezone=True), nullable=True))
    op.execute("UPDATE courses SET new_course_notified_at = now() WHERE status = 'PUBLISHED'")

    op.create_table(
        "push_subscriptions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=True),
        sa.Column("endpoint", sa.Text(), nullable=False),
        sa.Column("p256dh", sa.String(length=255), nullable=False),
        sa.Column("auth", sa.String(length=255), nullable=False),
        sa.Column("user_agent", sa.String(length=512), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_success_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("failure_count", sa.Integer(), nullable=False, server_default="0"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("endpoint"),
    )
    op.create_index(op.f("ix_push_subscriptions_user_id"), "push_subscriptions", ["user_id"])

    op.create_table(
        "notification_settings",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("vapid_public_key", sa.Text(), nullable=True),
        sa.Column("vapid_private_key", sa.Text(), nullable=True),
        sa.Column("new_course_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("new_course_title", sa.String(length=120), nullable=False),
        sa.Column("new_course_body", sa.String(length=300), nullable=False),
        sa.Column("inactivity_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("inactivity_days", sa.Integer(), nullable=False, server_default="7"),
        sa.Column("inactivity_max_reminders", sa.Integer(), nullable=False, server_default="3"),
        sa.Column("inactivity_email_fallback", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("inactivity_title", sa.String(length=120), nullable=False),
        sa.Column("inactivity_body", sa.String(length=300), nullable=False),
        sa.Column("inactivity_last_run_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )

    notification_kind = sa.Enum("NEW_COURSE", "INACTIVITY", "BROADCAST", "TEST", name="notification_kind")
    op.create_table(
        "notification_log",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("kind", notification_kind, nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("url", sa.String(length=1024), nullable=True),
        sa.Column("push_sent", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("push_failed", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("emails_queued", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_by_id", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_notification_log_created_at"), "notification_log", ["created_at"])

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
    now = datetime.now(timezone.utc)
    op.bulk_insert(
        email_triggers,
        [
            {
                "id": uuid.uuid4(),
                "key": "inactivity_reminder",
                "label": "Come-back reminder",
                "description": "Weekly reminder to a student who hasn’t opened a lesson for a while and hasn’t turned on push notifications (Admin > Notifications sets the timing).",
                "is_enabled": True,
                "subject": "Pick up where you left off: {{course_title}}",
                "body_html": "<p>Hi {{user_name}},</p><p>Your next lesson in <strong>{{course_title}}</strong> is waiting. A few minutes today keeps your progress going.</p><p><a href=\"{{resume_url}}\">Continue learning</a></p><p>You’re getting this because you’re enrolled in a course on WebMagic Informatica.</p>",
                "updated_at": now,
            },
            {
                "id": uuid.uuid4(),
                "key": "course_launched_waitlist",
                "label": "Course launched (Notify me list)",
                "description": "Sent once to everyone who pressed “Notify me” on a coming-soon course, when it is published.",
                "is_enabled": True,
                "subject": "{{course_title}} is now live",
                "body_html": "<p>Hi {{user_name}},</p><p>You asked us to let you know: <strong>{{course_title}}</strong> is now live and free to start.</p><p><a href=\"{{course_url}}\">Start the course</a></p>",
                "updated_at": now,
            },
        ],
    )


def downgrade() -> None:
    op.execute("DELETE FROM email_triggers WHERE key IN ('inactivity_reminder', 'course_launched_waitlist')")
    op.drop_index(op.f("ix_notification_log_created_at"), table_name="notification_log")
    op.drop_table("notification_log")
    sa.Enum(name="notification_kind").drop(op.get_bind(), checkfirst=True)
    op.drop_table("notification_settings")
    op.drop_index(op.f("ix_push_subscriptions_user_id"), table_name="push_subscriptions")
    op.drop_table("push_subscriptions")
    op.drop_column("courses", "new_course_notified_at")
    op.drop_column("users", "last_inactivity_reminder_at")
    op.drop_column("users", "inactivity_reminders_sent")
    op.drop_column("users", "last_active_at")
