"""daily report + visitor counter + branded email templates

- site_visitors / site_page_views: privacy-friendly daily visitor counting
  (hashed, daily-rotating visitor id; no IP stored).
- notification_settings.daily_report_enabled / daily_report_last_sent_on.
- Refreshes the default email templates (headings, buttons) -- only where an
  admin hasn't edited them, i.e. the body is still the original text.

Revision ID: e9b3c7a1d5f2
Revises: d4a7c2e9f1b3
Create Date: 2026-11-16 21:30:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "e9b3c7a1d5f2"
down_revision: Union[str, None] = "d4a7c2e9f1b3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# key -> (original body, new body)
TEMPLATES = {
    "user_welcome": [
        "<p>Hi {{user_name}},</p><p>Welcome to WebMagic Informatica! Your account ({{user_email}}) is ready — you can now browse the course catalog and get started.</p><p>See you inside,<br>The WebMagic Informatica Team</p>",
        "<h1>Welcome to WebMagic, {{user_name}}!</h1><p>Your account (<strong>{{user_email}}</strong>) is ready. Every course is free: short video lessons, hands-on labs and a certificate when you finish.</p><p><a class=\"btn\" href=\"{{site_url}}/courses\">Browse free courses</a></p><h2>A good place to start</h2><ul><li>Pick a <a href=\"{{site_url}}/learning-paths\">learning path</a> if you have a goal in mind, like DevOps or Cloud.</li><li>Do the labs: that's where it really sticks.</li><li>Finish a course to earn a shareable certificate.</li></ul><p>See you inside,<br>The WebMagic Informatica team</p>"
    ],
    "enrollment_confirmation": [
        "<p>Hi {{user_name}},</p><p>You have been enrolled in <strong>{{course_title}}</strong>. You can start learning right away from your dashboard.</p>",
        "<h1>You're in!</h1><p>Hi {{user_name}}, you're now enrolled in <strong>{{course_title}}</strong>. Your first lesson is ready whenever you are.</p><p><a class=\"btn\" href=\"{{site_url}}/student/my-courses\">Start learning</a></p><p class=\"small\">Tip: a few lessons a week is all it takes. We'll keep your place, so you can pick up right where you left off.</p>"
    ],
    "password_reset_requested": [
        "<p>Hi {{user_name}},</p><p>We received a request to reset your password. Click the link below to choose a new one — this link expires in 30 minutes and can only be used once.</p><p><a href=\"{{reset_url}}\">{{reset_url}}</a></p><p>If you didn’t request this, you can safely ignore this email.</p>",
        "<h1>Reset your password</h1><p>Hi {{user_name}}, we received a request to reset your password. Click the button to choose a new one. The link works once and expires in 30 minutes.</p><p><a class=\"btn\" href=\"{{reset_url}}\">Reset password</a></p><p class=\"small\">Button not working? Copy this link into your browser:<br><a href=\"{{reset_url}}\">{{reset_url}}</a></p><p class=\"small\">If you didn't ask for this, you can ignore this email. Your password won't change.</p>"
    ],
    "password_changed": [
        "<p>Hi {{user_name}},</p><p>This is a confirmation that your account password was just changed. If you made this change, no action is needed.</p><p>If you didn’t make this change, please contact us immediately.</p>",
        "<h1>Your password was changed</h1><p>Hi {{user_name}}, this is a confirmation that the password for your account was just changed. If that was you, there's nothing else to do.</p><p>If it wasn't you, please let us know right away so we can secure your account.</p><p><a class=\"btn\" href=\"{{site_url}}/contact\">Contact us</a></p>"
    ],
    "certificate_issued": [
        "<p>Hi {{user_name}},</p><p>Congratulations! Your certificate for <strong>{{title}}</strong> has been issued.</p><ul><li><strong>Certificate No.:</strong> {{certificate_number}}</li><li><strong>Verify at:</strong> {{verify_url}}</li></ul>",
        "<h1>Congratulations, {{user_name}}!</h1><p>You've earned your certificate for <strong>{{title}}</strong>. That's a real achievement, well done.</p><ul><li><strong>Certificate no.:</strong> {{certificate_number}}</li></ul><p><a class=\"btn\" href=\"{{verify_url}}\">View your certificate</a></p><p class=\"small\">Share the link on LinkedIn or with employers. Anyone can use it to verify the certificate is genuine.</p>"
    ],
    "course_launched_waitlist": [
        "<p>Hi {{user_name}},</p><p>You asked us to let you know: <strong>{{course_title}}</strong> is now live and free to start.</p><p><a href=\"{{course_url}}\">Start the course</a></p>",
        "<h1>{{course_title}} is live</h1><p>Hi {{user_name}}, you asked us to let you know, and it's here: <strong>{{course_title}}</strong> is now open and free to start.</p><p><a class=\"btn\" href=\"{{course_url}}\">Start the course</a></p>"
    ],
    "inactivity_reminder": [
        "<p>Hi {{user_name}},</p><p>Your next lesson in <strong>{{course_title}}</strong> is waiting. A few minutes today keeps your progress going.</p><p><a href=\"{{resume_url}}\">Continue learning</a></p><p>You’re getting this because you’re enrolled in a course on WebMagic Informatica.</p>",
        "<h1>Your next lesson is waiting</h1><p>Hi {{user_name}}, it's been a few days since you studied <strong>{{course_title}}</strong>. A few minutes today keeps your progress going.</p><p><a class=\"btn\" href=\"{{resume_url}}\">Continue learning</a></p><p class=\"small\">You're getting this because you're enrolled in a course on WebMagic Informatica. We send at most one reminder a week.</p>"
    ],
    "purchase_confirmation": [
        "<p>Hi {{user_name}},</p><p>Thanks for your purchase! Here are the details:</p><ul><li><strong>Item:</strong> {{item_title}}</li><li><strong>Amount:</strong> {{currency}} {{amount}}</li><li><strong>Order ID:</strong> {{order_id}}</li></ul><p>You now have full access — happy learning!</p>",
        "<h1>Payment received</h1><p>Hi {{user_name}}, thanks for your purchase. Here are the details:</p><ul><li><strong>Item:</strong> {{item_title}}</li><li><strong>Amount:</strong> {{currency}} {{amount}}</li><li><strong>Order ID:</strong> {{order_id}}</li></ul><p><a class=\"btn\" href=\"{{site_url}}/student/my-courses\">Go to My Learning</a></p>"
    ],
    "subscription_started": [
        "<p>Hi {{user_name}},</p><p>Your <strong>{{plan_name}}</strong> subscription ({{currency}} {{amount}}) is now active. You have full access to the course catalog.</p>",
        "<h1>Your {{plan_name}} plan is active</h1><p>Hi {{user_name}}, your <strong>{{plan_name}}</strong> subscription ({{currency}} {{amount}}) is now active, with full access to the course catalog.</p><p><a class=\"btn\" href=\"{{site_url}}/courses\">Explore courses</a></p>"
    ],
    "subscription_cancelled": [
        "<p>Hi {{user_name}},</p><p>Your <strong>{{plan_name}}</strong> subscription has been cancelled. You will keep access until the end of the current billing period.</p>",
        "<h1>Your subscription was cancelled</h1><p>Hi {{user_name}}, your <strong>{{plan_name}}</strong> subscription has been cancelled. You'll keep access until the end of the current billing period.</p><p>Changed your mind? You can come back anytime.</p><p><a class=\"btn\" href=\"{{site_url}}/courses\">Keep learning</a></p>"
    ],
    "contact_form_received": [
        "<p>New message from the contact form:</p><ul><li><strong>Name:</strong> {{sender_name}}</li><li><strong>Email:</strong> {{sender_email}}</li></ul><p>{{message}}</p>",
        "<h1>New contact message</h1><ul><li><strong>From:</strong> {{sender_name}}</li><li><strong>Email:</strong> {{sender_email}}</li></ul><blockquote>{{message}}</blockquote><p><a class=\"btn\" href=\"mailto:{{sender_email}}\">Reply to {{sender_name}}</a></p>"
    ],
    "advisor_enquiry_confirmed": [
        "<p>Hi {{name}},</p><p>Thanks for booking a time to talk with our admissions team. We&rsquo;ll call you at:</p><p><strong>{{slot_time}}</strong></p><p>Join via Google Meet: {{meet_link}}</p><p>See you then!</p>",
        "<h1>You're booked</h1><p>Hi {{name}}, thanks for booking a time to talk with our admissions team. We'll call you at:</p><p><strong>{{slot_time}}</strong></p><p>Join via Google Meet: {{meet_link}}</p><p>See you then!</p>"
    ],
    "advisor_enquiry_received": [
        "<p>New advisor callback booking:</p><ul><li><strong>Name:</strong> {{name}}</li><li><strong>Email:</strong> {{email}}</li><li><strong>Phone:</strong> {{phone}}</li><li><strong>Slot:</strong> {{slot_time}}</li><li><strong>Meet link:</strong> {{meet_link}}</li></ul><p>{{message}}</p>",
        "<h1>New advisor booking</h1><ul><li><strong>Name:</strong> {{name}}</li><li><strong>Email:</strong> {{email}}</li><li><strong>Phone:</strong> {{phone}}</li><li><strong>Slot:</strong> {{slot_time}}</li><li><strong>Meet link:</strong> {{meet_link}}</li></ul><blockquote>{{message}}</blockquote>"
    ],
    "event_registration_confirmation": [
        "<p>Hi {{user_name}},</p><p>You are confirmed for <strong>{{event_title}}</strong> on {{event_starts_at}}.</p><p>{{meeting_url}}</p>",
        "<h1>You're registered</h1><p>Hi {{user_name}}, you're confirmed for <strong>{{event_title}}</strong> on {{event_starts_at}}.</p><p>Join here when it starts: {{meeting_url}}</p><p class=\"small\">We'll see you there.</p>"
    ]
}


def upgrade() -> None:
    op.create_table(
        "site_visitors",
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("visitor_hash", sa.String(length=64), nullable=False),
        sa.Column("first_path", sa.String(length=200), nullable=False, server_default="/"),
        sa.Column("referrer_host", sa.String(length=120), nullable=False, server_default=""),
        sa.Column("page_views", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("first_seen_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("day", "visitor_hash"),
    )
    op.create_table(
        "site_page_views",
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("path", sa.String(length=200), nullable=False),
        sa.Column("views", sa.Integer(), nullable=False, server_default="0"),
        sa.PrimaryKeyConstraint("day", "path"),
    )
    op.add_column(
        "notification_settings",
        sa.Column("daily_report_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.add_column("notification_settings", sa.Column("daily_report_last_sent_on", sa.Date(), nullable=True))

    conn = op.get_bind()
    for key, (old, new) in TEMPLATES.items():
        conn.execute(
            sa.text("UPDATE email_triggers SET body_html = :new, updated_at = now() WHERE key = :key AND body_html = :old"),
            {"new": new, "old": old, "key": key},
        )


def downgrade() -> None:
    conn = op.get_bind()
    for key, (old, new) in TEMPLATES.items():
        conn.execute(
            sa.text("UPDATE email_triggers SET body_html = :old WHERE key = :key AND body_html = :new"),
            {"new": new, "old": old, "key": key},
        )
    op.drop_column("notification_settings", "daily_report_last_sent_on")
    op.drop_column("notification_settings", "daily_report_enabled")
    op.drop_table("site_page_views")
    op.drop_table("site_visitors")
