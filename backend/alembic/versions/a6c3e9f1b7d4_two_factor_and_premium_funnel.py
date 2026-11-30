"""Two-step sign-in, known devices and the Premium funnel click log (P6-03, P6-07)

- users.totp_*: authenticator secret (encrypted), pending secret during
  setup, when it was switched on, last used time step, hashed backup codes.
- user_devices: browsers an admin/instructor signed in from (hashed device
  id from the signed wm_device cookie), for new-device alerts.
- premium_clicks: first-party log of Get Premium / Upgrade clicks.
- users.totp_failed_count / totp_locked_until: wrong codes in a row and
  the 15-minute lock they trip.
- email triggers new_device_signin, two_step_failures and two_step_reset (only where missing).

Revision ID: a6c3e9f1b7d4
Revises: a6e2f8c4d0b1
Create Date: 2026-11-30
"""

import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "a6c3e9f1b7d4"
down_revision = "a6e2f8c4d0b1"
branch_labels = None
depends_on = None

TRIGGERS = [{
    "key": "new_device_signin",
    "label": "Sign-in from a new device (admins and instructors)",
    "description": (
        "Sent to an admin or instructor when their account signs in from a browser or device it hasn't used "
        "before. Variables: {{user_name}}, {{signin_time}}, {{device}} (e.g. Chrome on Windows), {{place}} "
        "(country when known, else \"Not available\"), {{place_line}} (a ready list item, empty when the place "
        "isn't known), {{security_url}}, {{forgot_url}}, {{site_url}}."
    ),
    "subject": "New sign-in to your WebMagic account",
    "body_html": (
        "<h1>New sign-in to your account</h1>"
        "<p>Hi {{user_name}}, your WebMagic Informatica account was just used to sign in from a device or browser "
        "we haven't seen before.</p>"
        "<ul><li><strong>When:</strong> {{signin_time}}</li><li><strong>Device:</strong> {{device}}</li>"
        "{{place_line}}</ul>"
        "<p>If this was you, there's nothing to do.</p>"
        "<p>If it wasn't you, change your password now and check your two-step sign-in.</p>"
        "<p><a class=\"btn\" href=\"{{forgot_url}}\">Change my password</a></p>"
        "<p class=\"small\">Two-step sign-in settings: <a href=\"{{security_url}}\">{{security_url}}</a></p>"
    ),
}, {
    "key": "two_step_failures",
    "label": "Two-step sign-in locked after wrong codes (admins and instructors)",
    "description": (
        "Sent when someone enters 10 wrong two-step sign-in codes in a row for an admin or instructor account, "
        "which locks code entry for 15 minutes. Whoever typed them already knew the password (or was signed in). "
        "Variables: {{user_name}}, {{failed_count}}, {{locked_until}}, {{security_url}}, {{forgot_url}}, "
        "{{site_url}}."
    ),
    "subject": "Wrong sign-in codes on your WebMagic account",
    "body_html": (
        "<h1>Several wrong sign-in codes</h1>"
        "<p>Hi {{user_name}}, {{failed_count}} wrong two-step sign-in codes were just entered for your WebMagic "
        "Informatica account, so code entry is paused until {{locked_until}}.</p>"
        "<p>If this was you, wait and try again, and check that the time on your phone is set automatically.</p>"
        "<p>If it wasn't you, someone knows your password. Change it now.</p>"
        "<p><a class=\"btn\" href=\"{{forgot_url}}\">Change my password</a></p>"
        "<p class=\"small\">Two-step sign-in settings: <a href=\"{{security_url}}\">{{security_url}}</a></p>"
    ),
}, {
    "key": "two_step_reset",
    "label": "Two-step sign-in reset by an admin (admins and instructors)",
    "description": (
        "Sent when an admin switches off someone's two-step sign-in (Admin -> Users) or the reset_two_factor "
        "script is run, so a reset nobody asked for is noticed. Variables: {{user_name}}, {{reset_time}}, "
        "{{reset_by}}, {{security_url}}, {{forgot_url}}, {{site_url}}."
    ),
    "subject": "Two-step sign-in was switched off on your WebMagic account",
    "body_html": (
        "<h1>Two-step sign-in was reset</h1>"
        "<p>Hi {{user_name}}, two-step sign-in on your WebMagic Informatica account was switched off on "
        "{{reset_time}} by {{reset_by}}. You can now sign in with just your password.</p>"
        "<p>Set it up again now:</p>"
        "<p><a class=\"btn\" href=\"{{security_url}}\">Set up two-step sign-in</a></p>"
        "<p>If you didn't ask for this, change your password and tell the site owner straight away.</p>"
        "<p class=\"small\"><a href=\"{{forgot_url}}\">Change my password</a></p>"
    ),
}]


def upgrade() -> None:
    op.add_column("users", sa.Column("totp_secret", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("totp_pending_secret", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("totp_enabled_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("totp_last_step", sa.BigInteger(), nullable=True))
    op.add_column("users", sa.Column("totp_backup_codes", sa.JSON(), nullable=True))
    op.add_column("users", sa.Column("totp_failed_count", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("users", sa.Column("totp_locked_until", sa.DateTime(timezone=True), nullable=True))

    op.create_table(
        "user_devices",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("device_hash", sa.String(64), nullable=False),
        sa.Column("label", sa.String(120), nullable=False, server_default=""),
        sa.Column("first_seen_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "device_hash", name="uq_user_device"),
    )
    op.create_index("ix_user_devices_user_id", "user_devices", ["user_id"])

    op.create_table(
        "premium_clicks",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("source", sa.String(48), nullable=False),
        sa.Column("path", sa.String(200), nullable=False, server_default="/"),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("anon_hash", sa.String(64), nullable=True),
    )
    op.create_index("ix_premium_clicks_created", "premium_clicks", ["created_at"])
    op.create_index("ix_premium_clicks_user_id", "premium_clicks", ["user_id"])

    conn = op.get_bind()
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
    for trigger in TRIGGERS:
        exists = conn.scalar(sa.text("SELECT 1 FROM email_triggers WHERE key = :key"), {"key": trigger["key"]})
        if not exists:
            op.bulk_insert(
                email_triggers,
                [{"id": uuid.uuid4(), "is_enabled": True, "updated_at": datetime.now(timezone.utc), **trigger}],
            )


def downgrade() -> None:
    for trigger in TRIGGERS:
        op.execute(sa.text("DELETE FROM email_triggers WHERE key = :key").bindparams(key=trigger["key"]))
    op.drop_index("ix_premium_clicks_user_id", "premium_clicks")
    op.drop_index("ix_premium_clicks_created", "premium_clicks")
    op.drop_table("premium_clicks")
    op.drop_index("ix_user_devices_user_id", "user_devices")
    op.drop_table("user_devices")
    for column in ("totp_locked_until", "totp_failed_count", "totp_backup_codes", "totp_last_step", "totp_enabled_at", "totp_pending_secret", "totp_secret"):
        op.drop_column("users", column)
