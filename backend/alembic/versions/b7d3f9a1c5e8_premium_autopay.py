"""Premium monthly auto-pay (P7-01..P7-05)

- subscriptions.autopay_state (NULL except auto-pay rows: created, active,
  pending, halted, cancelled, completed, abandoned) and
  subscriptions.autopay_next_charge_at (Razorpay's next debit).
- subscription_plan_definitions.autopay_razorpay_plan_id /
  autopay_plan_amount: the Razorpay monthly Plan behind auto-pay and the
  price it was made for (a price change makes a new plan for new sign-ups).
- premium_autopay_charges: one row per Razorpay payment that paid for a
  month, unique on razorpay_payment_id, so each payment extends Premium once.
- Four editable email triggers with default copy: premium_autopay_started,
  premium_autopay_renewed, premium_autopay_failed, premium_autopay_cancelled.
  Added only where the key is missing.

Revision ID: b7d3f9a1c5e8
Revises: a6e2c8f4b1d7
Create Date: 2026-11-30
"""

import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "b7d3f9a1c5e8"
down_revision = "a6e2c8f4b1d7"
branch_labels = None
depends_on = None

_MANAGE = (
    '<p class="small">Manage or cancel auto-pay any time in '
    '<a href="{{manage_url}}">My Profile → Account &amp; security</a>. Cancelling stops future payments; '
    "you keep Premium until the end of the time you've paid for.</p>"
)

TRIGGERS = [
    {
        "key": "premium_autopay_started",
        "label": "Premium: auto-pay started (receipt)",
        "description": (
            "Sent straight away when a learner turns on Premium monthly auto-pay and the first payment goes "
            "through, with the receipt. Always sent. Variables: {{user_name}}, {{receipt_lines}} (Plan, Amount "
            "paid, Paid on, Premium until, Next payment), {{features_list}} (the plan's features as <li> items), "
            "{{first_steps}} (up to three steps they haven't done yet), {{amount_paid}}, {{paid_on}}, "
            "{{valid_until}} (paid-until date), {{next_charge_date}}, {{monthly_amount}}, {{order_ref}}, "
            "{{manage_url}} (My Profile, where auto-pay is cancelled), {{dashboard_url}}."
        ),
        "subject": "Premium Career auto-pay is on, {{user_name}}",
        "body_html": (
            "<h1>Welcome to Premium Career</h1>"
            "<p>Hi {{user_name}}, thank you for joining. Monthly auto-pay is on and your Premium is active now.</p>"
            "<blockquote>{{receipt_lines}}</blockquote>"
            "<p>Auto-pay renews every month at {{monthly_amount}} through UPI AutoPay, your card or your bank "
            "mandate. Razorpay tells you before each payment is taken.</p>"
            "<h2>What's included</h2><ul>{{features_list}}</ul>"
            "{{first_steps}}" + _MANAGE + '<p class="small">{{order_ref}}. Questions? Just reply to this email.</p>'
        ),
    },
    {
        "key": "premium_autopay_renewed",
        "label": "Premium: auto-pay renewed (receipt)",
        "description": (
            "Sent when a monthly auto-pay payment goes through and Premium is extended by a month. Always sent. "
            "Variables: {{user_name}}, {{receipt_lines}} (Added, Amount paid, Paid on, Premium until, Next "
            "payment), {{amount_paid}}, {{paid_on}}, {{valid_until}}, {{next_charge_date}}, {{monthly_amount}}, "
            "{{order_ref}}, {{manage_url}}, {{dashboard_url}}."
        ),
        "subject": "Receipt: Premium Career renewed until {{valid_until}}",
        "body_html": (
            "<h1>Thank you, your Premium has renewed</h1>"
            "<p>Hi {{user_name}}, this month's auto-pay payment went through and your Premium Career now runs "
            "until {{valid_until}}.</p>"
            "<blockquote>{{receipt_lines}}</blockquote>"
            '<a class="btn" href="{{dashboard_url}}">Go to your dashboard</a>'
            + _MANAGE
            + '<p class="small">{{order_ref}}. Questions? Just reply to this email.</p>'
        ),
    },
    {
        "key": "premium_autopay_failed",
        "label": "Premium: auto-pay payment failed",
        "description": (
            "Sent once per billing month when Razorpay reports that a monthly auto-pay payment failed (the "
            "subscription is pending while Razorpay retries, or halted after the retries). Always sent. "
            "Variables: {{user_name}}, {{valid_until}} (Premium stays on until this date), {{monthly_amount}}, "
            "{{retry_line}} (while Razorpay retries: 'Razorpay will try again...'; once halted: 'Razorpay has "
            "stopped trying, so auto-pay is paused...'), {{renew_url}} (the Premium page, to turn auto-pay on again with another payment method or buy a "
            "pass), {{manage_url}}."
        ),
        "subject": "Payment failed: please update your Premium Career payment method",
        "body_html": (
            "<h1>We couldn't take this month's payment</h1>"
            "<p>Hi {{user_name}}, the {{monthly_amount}} auto-pay payment for Premium Career didn't go through. "
            "This usually means the UPI mandate was paused, the card expired or the account didn't have enough "
            "balance.</p>"
            "<p>Your Premium stays on until <strong>{{valid_until}}</strong>. {{retry_line}}</p>"
            '<a class="btn" href="{{renew_url}}">Update payment method</a>' + _MANAGE
        ),
    },
    {
        "key": "premium_autopay_cancelled",
        "label": "Premium: auto-pay cancelled",
        "description": (
            "Sent when Premium monthly auto-pay is cancelled (by the learner, by an admin, or by Razorpay after "
            "failed payments). Always sent. Variables: {{user_name}}, {{valid_until}} (Premium stays on until "
            "this date), {{renew_url}}, {{dashboard_url}}."
        ),
        "subject": "Premium Career auto-pay is cancelled",
        "body_html": (
            "<h1>Auto-pay is cancelled</h1>"
            "<p>Hi {{user_name}}, monthly auto-pay for Premium Career is now off, and nothing more will be "
            "charged.</p>"
            "<p>You keep Premium until <strong>{{valid_until}}</strong>. Your CV, applications and interview "
            "history stay saved, so you can pick up where you left off whenever you come back.</p>"
            '<a class="btn" href="{{renew_url}}">Turn auto-pay back on</a>'
            '<p class="small">Questions? Just reply to this email.</p>'
        ),
    },
]

KEYS = [t["key"] for t in TRIGGERS]


def upgrade() -> None:
    op.add_column("subscriptions", sa.Column("autopay_state", sa.String(16), nullable=True))
    op.add_column("subscriptions", sa.Column("autopay_next_charge_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index("ix_subscriptions_autopay_state", "subscriptions", ["autopay_state"])
    op.add_column("subscription_plan_definitions", sa.Column("autopay_razorpay_plan_id", sa.String(64), nullable=True))
    op.add_column("subscription_plan_definitions", sa.Column("autopay_plan_amount", sa.Numeric(10, 2), nullable=True))

    op.create_table(
        "premium_autopay_charges",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "subscription_id", sa.Uuid(), sa.ForeignKey("subscriptions.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("order_id", sa.Uuid(), sa.ForeignKey("orders.id", ondelete="SET NULL"), nullable=True),
        sa.Column("razorpay_payment_id", sa.String(64), nullable=False),
        sa.Column("amount", sa.Numeric(10, 2), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False, server_default="INR"),
        sa.Column("first", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("source", sa.String(16), nullable=False),
        sa.Column("period_end", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("razorpay_payment_id", name="uq_premium_autopay_charges_payment"),
    )
    op.create_index("ix_premium_autopay_charges_subscription_id", "premium_autopay_charges", ["subscription_id"])
    op.create_index("ix_premium_autopay_charges_user_id", "premium_autopay_charges", ["user_id"])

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
    # Without autopay_state, an unpaid auto-pay checkout (CREATED, no end date)
    # would read as a live old-style subscription: close those first.
    op.execute(
        sa.text(
            "UPDATE subscriptions SET status = 'CANCELLED', cancelled_at = COALESCE(cancelled_at, now()) "
            "WHERE autopay_state IS NOT NULL AND (status = 'CREATED' OR current_period_end IS NULL)"
        )
    )
    op.execute(sa.text("DELETE FROM email_triggers WHERE key = ANY(:keys)").bindparams(keys=KEYS))
    op.drop_index("ix_premium_autopay_charges_user_id", "premium_autopay_charges")
    op.drop_index("ix_premium_autopay_charges_subscription_id", "premium_autopay_charges")
    op.drop_table("premium_autopay_charges")
    op.drop_column("subscription_plan_definitions", "autopay_plan_amount")
    op.drop_column("subscription_plan_definitions", "autopay_razorpay_plan_id")
    op.drop_index("ix_subscriptions_autopay_state", "subscriptions")
    op.drop_column("subscriptions", "autopay_next_charge_at")
    op.drop_column("subscriptions", "autopay_state")
