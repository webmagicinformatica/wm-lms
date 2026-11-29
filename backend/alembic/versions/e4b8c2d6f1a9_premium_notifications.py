"""Premium notifications (P2-23): send ledger, learner preferences, email triggers

- premium_notices: one row per Premium message sent or queued (user, kind,
  ref, channel, sent_at), so nothing repeats and the one-email-a-day rule
  can be checked (app/services/premium_notifications.py).
- users.premium_tips_email / premium_value_alerts / premium_expiry_reminders
  (default on) and users.premium_checklist_dismissed_at.
- Nine editable email triggers with default copy: premium_welcome,
  premium_renewed, premium_nudge_setup, premium_nudge_cv,
  premium_nudge_interview, premium_job_match, application_followup,
  premium_expiring, premium_expired. Added only where the key is missing.

Revision ID: e4b8c2d6f1a9
Revises: d1e5f8a2b3c4
Create Date: 2026-11-29
"""

import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "e4b8c2d6f1a9"
down_revision = "d1e5f8a2b3c4"
branch_labels = None
depends_on = None

_TURN_OFF = (
    '<p class="small">You get this as a Premium Career member. '
    '<a href="{{preferences_url}}">Choose which Premium emails you get</a>.</p>'
)

TRIGGERS = [
    {
        "key": "premium_welcome",
        "label": "Premium: welcome and receipt",
        "description": (
            "Sent straight away when someone buys Premium Career (or an admin grants it), with the receipt. "
            "Always sent, whatever the learner's preferences. Variables: {{user_name}}, {{plan_period}} "
            "(e.g. 30 days, 1 year), {{amount_paid}} (e.g. ₹399, or 'Nil (granted by the WebMagic team)'), "
            "{{valid_until}} (India date), {{order_ref}}, {{features_list}} (the plan's features as <li> items), "
            "{{setup_url}}, {{cv_url}}, {{interview_url}}, {{dashboard_url}}."
        ),
        "subject": "Welcome to Premium Career, {{user_name}}",
        "body_html": (
            "<h1>Welcome to Premium Career</h1>"
            "<p>Hi {{user_name}}, thank you for joining. Your pass is active and everything is ready for you.</p>"
            "<blockquote><strong>Plan:</strong> Premium Career, {{plan_period}}<br>"
            "<strong>Amount paid:</strong> {{amount_paid}}<br>"
            "<strong>Valid until:</strong> {{valid_until}}</blockquote>"
            "<h2>What's included</h2><ul>{{features_list}}</ul>"
            "<h2>Three first steps</h2>"
            "<p><strong>1. Finish your setup</strong> (about 3 minutes). Tell us the role you want, so job matches, "
            "CV tailoring and the AI coach fit you.</p>"
            '<a class="btn" href="{{setup_url}}">Finish setup</a>'
            "<p><strong>2. Upload your CV.</strong> We read it into the CV builder, and you can check it against any "
            'job on the site. <a href="{{cv_url}}">Upload your CV</a></p>'
            "<p><strong>3. Try a mock interview.</strong> About 15 minutes, with a score and feedback on every answer. "
            '<a href="{{interview_url}}">Start a mock interview</a></p>'
            '<p class="small">{{order_ref}}. Your pass does not renew by itself, so nothing more will be charged; '
            "we'll remind you before it ends. Questions? Just reply to this email.</p>"
        ),
    },
    {
        "key": "premium_renewed",
        "label": "Premium: renewed or extended",
        "description": (
            "Sent straight away when a learner who still has Premium buys another pass (or an admin extends it). "
            "Always sent. Variables: {{user_name}}, {{plan_period}} (time added), {{amount_paid}}, "
            "{{valid_until}} (new end, India date), {{order_ref}}, {{dashboard_url}}."
        ),
        "subject": "Your Premium Career pass now runs until {{valid_until}}",
        "body_html": (
            "<h1>Thank you for renewing</h1>"
            "<p>Hi {{user_name}}, your Premium Career pass has been extended. The new time starts where your "
            "old pass ended, so you lose nothing.</p>"
            "<blockquote><strong>Added:</strong> {{plan_period}}<br>"
            "<strong>Amount paid:</strong> {{amount_paid}}<br>"
            "<strong>Now valid until:</strong> {{valid_until}}</blockquote>"
            '<a class="btn" href="{{dashboard_url}}">Go to your dashboard</a>'
            '<p class="small">{{order_ref}}. Passes never renew by themselves. Questions? Just reply to this email.</p>'
        ),
    },
    {
        "key": "premium_nudge_setup",
        "label": "Premium: day 1, finish setup",
        "description": (
            "Sent one day after a Premium pass starts, only if the learner hasn't finished setup (onboarding). "
            "Part of 'Premium tips'. Variables: {{user_name}}, {{setup_url}}, {{preferences_url}}."
        ),
        "subject": "{{user_name}}, 3 minutes to make Premium fit you",
        "body_html": (
            "<h1>One small step makes everything fit you</h1>"
            "<p>Hi {{user_name}}, tell us the role you're aiming for, your experience and where you'd like to work. "
            "Job matches, CV tailoring and the AI coach all use it. It takes about 3 minutes.</p>"
            '<a class="btn" href="{{setup_url}}">Finish setup</a>' + _TURN_OFF
        ),
    },
    {
        "key": "premium_nudge_cv",
        "label": "Premium: day 3, add your CV",
        "description": (
            "Sent three days after a Premium pass starts, only if the learner hasn't saved a CV. Part of "
            "'Premium tips'. Variables: {{user_name}}, {{cv_url}}, {{preferences_url}}."
        ),
        "subject": "Add your CV and see how it scores",
        "body_html": (
            "<h1>Your CV, ready for every application</h1>"
            "<p>Hi {{user_name}}, upload the CV you have now (PDF or Word). We read it into the CV builder, where "
            "you can tidy it into a clean, ATS-friendly layout and check it against any job to see the missing "
            "keywords.</p>"
            '<a class="btn" href="{{cv_url}}">Upload your CV</a>' + _TURN_OFF
        ),
    },
    {
        "key": "premium_nudge_interview",
        "label": "Premium: day 7, try a mock interview",
        "description": (
            "Sent a week after a Premium pass starts, only if the learner hasn't finished a mock interview. "
            "Part of 'Premium tips'. Variables: {{user_name}}, {{interview_url}}, {{preferences_url}}."
        ),
        "subject": "Practise one interview this week",
        "body_html": (
            "<h1>Practise before the real one</h1>"
            "<p>Hi {{user_name}}, a mock interview takes about 15 minutes. Pick a role or a job you like, answer six "
            "questions, and get a score with clear feedback on each answer, so you know exactly what to work on.</p>"
            '<a class="btn" href="{{interview_url}}">Start a mock interview</a>' + _TURN_OFF
        ),
    },
    {
        "key": "premium_job_match",
        "label": "Premium: new job matches you",
        "description": (
            "Sent when a newly published job matches a Premium member at 80% or more and they have no push "
            "notifications on (otherwise they get a push instead). Part of 'Job matches and follow-ups'. "
            "Variables: {{user_name}}, {{job_title}}, {{company_name}}, {{job_location}}, {{match_score}}, "
            "{{job_url}}, {{preferences_url}}."
        ),
        "subject": "New job for you: {{job_title}} at {{company_name}}",
        "body_html": (
            "<h1>A new job that fits you</h1>"
            "<p>Hi {{user_name}}, this role was just published and matches your skills and goals.</p>"
            "<blockquote><strong>{{job_title}}</strong><br>{{company_name}} · {{job_location}}<br>"
            "Match: {{match_score}}%</blockquote>"
            "<p>Open it to see how ready you are, check your CV against it and apply while it's fresh.</p>"
            '<a class="btn" href="{{job_url}}">View the job</a>' + _TURN_OFF
        ),
    },
    {
        "key": "application_followup",
        "label": "Premium: follow up on an application",
        "description": (
            "Sent once per application, 7 days after a Premium member marks it Applied with no change since. "
            "Part of 'Job matches and follow-ups'. Variables: {{user_name}}, {{job_title}}, {{company_name}}, "
            "{{applied_on}}, {{applications_url}}, {{preferences_url}}."
        ),
        "subject": "Any news from {{company_name}}?",
        "body_html": (
            "<h1>A week since you applied</h1>"
            "<p>Hi {{user_name}}, on {{applied_on}} you applied for <strong>{{job_title}}</strong> at "
            "{{company_name}}. If you've heard back, update it in your tracker. If not, a short, polite note to the "
            "recruiter often helps, and it's a good time to apply to two or three similar roles.</p>"
            '<a class="btn" href="{{applications_url}}">Update your tracker</a>' + _TURN_OFF
        ),
    },
    {
        "key": "premium_expiring",
        "label": "Premium: pass ending soon",
        "description": (
            "Sent 7, 3 and 1 days before a Premium pass ends (once each; not if they've renewed). Part of "
            "'Pass expiry reminders'. Variables: {{user_name}}, {{days_left_text}} (e.g. 7 days, 1 day), "
            "{{end_date}} (India date), {{renew_url}}, {{monthly_price}}, {{yearly_price}}, {{yearly_saving}}, "
            "{{yearly_offer}} (a sentence about the 1-year pass for 30-day buyers, empty otherwise), "
            "{{preferences_url}}."
        ),
        "subject": "Your Premium Career pass ends in {{days_left_text}}",
        "body_html": (
            "<h1>Your pass ends on {{end_date}}</h1>"
            "<p>Hi {{user_name}}, your Premium Career pass has {{days_left_text}} left. Passes don't renew by "
            "themselves, so nothing will be charged. To keep job matches, CV checks and mock interviews, renew "
            "before then; the days you have left carry over.</p>"
            "{{yearly_offer}}"
            '<a class="btn" href="{{renew_url}}">Renew Premium</a>' + _TURN_OFF
        ),
    },
    {
        "key": "premium_expired",
        "label": "Premium: pass has ended",
        "description": (
            "Sent on the day a Premium pass ends and once more 3 days later (not if they've renewed). Part of "
            "'Pass expiry reminders'. Variables: {{user_name}}, {{end_date}} (India date), {{renew_url}}, "
            "{{monthly_price}}, {{yearly_price}}, {{yearly_saving}}, {{yearly_offer}}, {{preferences_url}}."
        ),
        "subject": "Your Premium Career pass has ended",
        "body_html": (
            "<h1>Your Premium pass has ended</h1>"
            "<p>Hi {{user_name}}, your Premium Career pass ended on {{end_date}}. Your CV, applications and "
            "interview history are saved, and your courses carry on as before. Renew any time to pick up where "
            "you left off.</p>"
            "{{yearly_offer}}"
            '<a class="btn" href="{{renew_url}}">Renew Premium</a>'
            '<p class="small">You get this because your Premium Career pass ended. '
            '<a href="{{preferences_url}}">Turn off expiry reminders</a>.</p>'
        ),
    },
]

KEYS = [t["key"] for t in TRIGGERS]


def upgrade() -> None:
    op.create_table(
        "premium_notices",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("kind", sa.String(32), nullable=False),
        sa.Column("ref", sa.String(120), nullable=False),
        sa.Column("channel", sa.String(8), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("user_id", "kind", "ref", "channel", name="uq_premium_notice"),
    )
    op.create_index("ix_premium_notices_user_sent", "premium_notices", ["user_id", "sent_at"])

    for column in ("premium_tips_email", "premium_value_alerts", "premium_expiry_reminders"):
        op.add_column("users", sa.Column(column, sa.Boolean(), nullable=False, server_default=sa.true()))
    op.add_column("users", sa.Column("premium_checklist_dismissed_at", sa.DateTime(timezone=True), nullable=True))

    conn = op.get_bind()
    existing = set(conn.scalars(sa.text("SELECT key FROM email_triggers WHERE key = ANY(:keys)"), {"keys": KEYS}))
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
    rows = [
        {"id": uuid.uuid4(), "is_enabled": True, "updated_at": now, **t} for t in TRIGGERS if t["key"] not in existing
    ]
    if rows:
        op.bulk_insert(email_triggers, rows)


def downgrade() -> None:
    op.execute(sa.text("DELETE FROM email_triggers WHERE key = ANY(:keys)").bindparams(keys=KEYS))
    op.drop_column("users", "premium_checklist_dismissed_at")
    for column in ("premium_expiry_reminders", "premium_value_alerts", "premium_tips_email"):
        op.drop_column("users", column)
    op.drop_index("ix_premium_notices_user_sent", "premium_notices")
    op.drop_table("premium_notices")
