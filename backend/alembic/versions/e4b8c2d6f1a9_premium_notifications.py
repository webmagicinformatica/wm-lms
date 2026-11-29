"""Premium notifications (P2-23): send ledger, learner preferences, email triggers

- premium_notices: one row per Premium message sent or queued (user, kind,
  ref, channel, sent_at), so nothing repeats and the one-email-a-day rule
  can be checked (app/services/premium_notifications.py); a partial index
  on created_at WHERE sent_at IS NULL serves the hourly queue scan.
- users.premium_tips_email / premium_value_alerts / premium_expiry_reminders
  (default on) and users.premium_checklist_dismissed_at.
- Nine editable email triggers with default copy: premium_welcome,
  premium_renewed, premium_nudge_setup, premium_nudge_cv,
  premium_nudge_interview, premium_job_match, application_followup,
  premium_expiring, premium_expired. Added only where the key is missing.

Revision ID: e4b8c2d6f1a9
Revises: e3a7c9d1f5b2
Create Date: 2026-11-29
"""

import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "e4b8c2d6f1a9"
down_revision = "e3a7c9d1f5b2"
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
            "Always sent, whatever the learner's preferences. Variables: {{user_name}}, {{welcome_heading}} "
            "('Welcome to Premium Career', or 'Welcome back to Premium Career' for a returning member), "
            "{{welcome_line}} (thanks for joining / welcome back / a gift from the WebMagic team), "
            "{{receipt_lines}} (Plan, Amount paid, Paid on, Valid until for a paid pass; Plan, Valid until and "
            "'A gift from the WebMagic team' for a grant), {{first_steps}} (up to three steps they haven't done "
            "yet, with links), {{closing_note}} (order reference and 'nothing more will be charged' for a paid "
            "pass), {{features_list}} (the plan's features as <li> items), {{plan_period}} (e.g. 30 days, "
            "1 year), {{amount_paid}}, {{paid_on}}, {{valid_until}} (India dates), {{order_ref}} "
            "(e.g. Order WM-3F2A9C4E; empty for a grant), {{setup_url}}, {{cv_url}}, {{interview_url}}, "
            "{{dashboard_url}}."
        ),
        "subject": "{{welcome_heading}}, {{user_name}}",
        "body_html": (
            "<h1>{{welcome_heading}}</h1>"
            "<p>Hi {{user_name}}, {{welcome_line}}</p>"
            "<blockquote>{{receipt_lines}}</blockquote>"
            "<h2>What's included</h2><ul>{{features_list}}</ul>"
            "{{first_steps}}"
            '<p class="small">{{closing_note}}</p>'
        ),
    },
    {
        "key": "premium_renewed",
        "label": "Premium: renewed or extended",
        "description": (
            "Sent straight away when a learner who still has Premium buys another pass (or an admin extends it). "
            "Always sent. Variables: {{user_name}}, {{renewed_heading}} ('Thank you for renewing', or 'Your "
            "pass has been extended' when an admin extended it), {{renewed_line}}, {{receipt_lines}} (Added, "
            "Amount paid, Paid on, Now valid until; no amount for an admin extension), {{closing_note}}, "
            "{{plan_period}} (time added), {{amount_paid}}, {{paid_on}}, {{valid_until}} (new end, India date), "
            "{{order_ref}}, {{dashboard_url}}."
        ),
        "subject": "Your Premium Career pass now runs until {{valid_until}}",
        "body_html": (
            "<h1>{{renewed_heading}}</h1>"
            "<p>Hi {{user_name}}, {{renewed_line}}</p>"
            "<blockquote>{{receipt_lines}}</blockquote>"
            '<a class="btn" href="{{dashboard_url}}">Go to your dashboard</a>'
            '<p class="small">{{closing_note}}</p>'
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
            "Sent when a newly published job is a strong match for a Premium member (80% or more of their skills, "
            "or one of their target roles) and they have no push notifications on (otherwise they get a push "
            "instead). At most one Premium email a day, so a held-back one can go a day or two later. Part of "
            "'Job matches and follow-ups'. Variables: {{user_name}}, {{job_title}}, {{company_name}}, "
            "{{job_location}}, {{match_reason}} (e.g. '86% match with your skills', or 'Matches your target "
            "role'), {{match_score}} (the skills match, 0-100), {{published_on}} (India date), {{job_url}}, "
            "{{preferences_url}}."
        ),
        "subject": "New job for you: {{job_title}} at {{company_name}}",
        "body_html": (
            "<h1>A new job that fits you</h1>"
            "<p>Hi {{user_name}}, this role was published on {{published_on}} and matches your skills and goals.</p>"
            "<blockquote><strong>{{job_title}}</strong><br>{{company_name}} · {{job_location}}<br>"
            "{{match_reason}}</blockquote>"
            "<p>Open it to see how ready you are, check your CV against it and apply.</p>"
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
            "'Pass expiry reminders'. Variables: {{user_name}}, {{expired_subject}}, {{expired_heading}} and "
            "{{expired_intro}} (different for each send: on the day, 'Your Premium Career pass has ended'; 3 days "
            "later, 'Your CV and job matches are waiting for you', with how many new matching jobs were "
            "published since), {{end_date}} (India date), {{renew_url}}, {{monthly_price}}, {{yearly_price}}, "
            "{{yearly_saving}}, {{yearly_offer}}, {{preferences_url}}."
        ),
        "subject": "{{expired_subject}}",
        "body_html": (
            "<h1>{{expired_heading}}</h1>"
            "<p>Hi {{user_name}}, {{expired_intro}}</p>"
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
    # The hourly run's queue scan (rows waiting to be sent), kept small.
    op.create_index(
        "ix_premium_notices_queued", "premium_notices", ["created_at"], postgresql_where=sa.text("sent_at IS NULL")
    )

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
    op.drop_index("ix_premium_notices_queued", "premium_notices")
    op.drop_index("ix_premium_notices_user_sent", "premium_notices")
    op.drop_table("premium_notices")
