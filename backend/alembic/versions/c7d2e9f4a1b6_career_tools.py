"""Premium Career tools: ATS check + cover letter, application tracker,
weekly job alerts, AI mock interviews

- job_apply_kits, job_applications, job_alert_prefs, mock_interviews
- job_feed_settings.alerts_last_week: ISO week the weekly alert last went out
- saved jobs become "Saved" rows in the tracker
- the Premium feature list drops "(coming soon)" from interview prep and the
  application tracker, which ship with this change

Revision ID: c7d2e9f4a1b6
Revises: b4e1c7a9d3f2
Create Date: 2026-11-29
"""

import json

import sqlalchemy as sa
from alembic import op

revision = "c7d2e9f4a1b6"
down_revision = "b4e1c7a9d3f2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "job_apply_kits",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("job_opportunities.id", ondelete="CASCADE"), nullable=False),
        sa.Column("ats", sa.JSON(), nullable=True),
        sa.Column("ats_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cover_letter", sa.Text(), nullable=True),
        sa.Column("cover_tone", sa.String(32), nullable=True),
        sa.Column("cover_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("user_id", "job_id", name="uq_apply_kit_user_job"),
    )
    op.create_index("ix_job_apply_kits_user_id", "job_apply_kits", ["user_id"])
    op.create_index("ix_job_apply_kits_job_id", "job_apply_kits", ["job_id"])

    op.create_table(
        "job_applications",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("job_opportunities.id", ondelete="CASCADE"), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="SAVED"),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("applied_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "job_id", name="uq_job_application_user_job"),
    )
    op.create_index("ix_job_applications_user_id", "job_applications", ["user_id"])
    op.create_index("ix_job_applications_job_id", "job_applications", ["job_id"])

    op.create_table(
        "job_alert_prefs",
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("last_sent_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "mock_interviews",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("job_opportunities.id", ondelete="SET NULL"), nullable=True),
        sa.Column("role_title", sa.String(255), nullable=False),
        sa.Column("questions", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("answers", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("status", sa.String(16), nullable=False, server_default="in_progress"),
        sa.Column("overall_score", sa.Integer(), nullable=True),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("strengths", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("improvements", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_mock_interviews_user_id", "mock_interviews", ["user_id"])
    op.create_index("ix_mock_interviews_job_id", "mock_interviews", ["job_id"])

    op.add_column("job_feed_settings", sa.Column("alerts_last_week", sa.String(10), nullable=True))

    conn = op.get_bind()
    conn.execute(
        sa.text(
            "INSERT INTO job_applications (id, user_id, job_id, status, created_at, updated_at) "
            "SELECT id, user_id, job_id, 'SAVED', created_at, created_at FROM saved_jobs "
            "ON CONFLICT DO NOTHING"
        )
    )
    row = conn.execute(sa.text("SELECT id, features FROM subscription_plan_definitions WHERE plan = 'PREMIUM'")).first()
    if row is not None and row[1]:
        features = row[1] if isinstance(row[1], list) else json.loads(row[1])
        cleaned = [f.replace(" (coming soon)", "") if isinstance(f, str) else f for f in features]
        if cleaned != features:
            conn.execute(
                sa.text("UPDATE subscription_plan_definitions SET features = :f WHERE id = :id"),
                {"f": json.dumps(cleaned), "id": row[0]},
            )


def downgrade() -> None:
    op.drop_column("job_feed_settings", "alerts_last_week")
    op.drop_table("mock_interviews")
    op.drop_table("job_alert_prefs")
    op.drop_table("job_applications")
    op.drop_table("job_apply_kits")
