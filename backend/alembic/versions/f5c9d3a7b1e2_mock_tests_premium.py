"""Mock tests sell Premium (Phase 2e, P2-37 to P2-41)

- mock_readiness_attempts: the free 15-question readiness check per pack
  (question set stored per attempt; emailed_at marks the results email;
  at most one ungraded attempt per learner and pack).
- mock_tutor_messages: AI tutor explanations on the full-exam review screen
  (Premium; one per attempt and question, today's rows count toward 30/day;
  an empty answer is a placeholder while the AI answers).
- mock_study_matches: lessons matched to each exam domain, once per pack
  (the study plan after every full exam); matched_by is 'ai' or 'keywords'.
- Email trigger mock_readiness_result (editable; added only if missing).
- The Premium plan's mock test feature line mentions the AI tutor and study
  plan, only if the admin hasn't changed it from the original wording.

Revision ID: f5c9d3a7b1e2
Revises: e4b8c2d6f1a9
Create Date: 2026-11-29
"""

import json
import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

revision = "f5c9d3a7b1e2"
down_revision = "e4b8c2d6f1a9"
branch_labels = None
depends_on = None

OLD_FEATURE = (
    "Every certification mock test: Full-length, timed practice exams with explanations for AWS, Azure, "
    "Google Cloud and more."
)
NEW_FEATURE = (
    "Every certification mock test: Full-length, timed practice exams for in-demand cloud certifications, with "
    "an AI tutor that explains your mistakes and a study plan after every exam."
)

TRIGGER = {
    "key": "mock_readiness_result",
    "label": "Mock tests: readiness check result",
    "description": (
        "Sent straight after a learner finishes a free 15-question readiness check (at most one a day per exam; "
        "not sent if they turned off email reminders under Profile > Notifications). Variables: {{user_name}}, "
        "{{exam_code}} (e.g. SAA-C03), {{certification_title}}, {{readiness_percent}} (e.g. 67%), "
        "{{readiness_label}} (e.g. 'Almost exam-ready'), {{score_line}} (e.g. '10 of 15 correct'), "
        "{{domain_lines}} (one <li> per exam domain with its score), {{weakest_domain}}, {{next_step}} "
        "(a paragraph: for learners without Premium, what Premium unlocks; for members, 'take a full exam'), "
        "{{next_check_on}} (India date the check can be retaken), {{result_url}}, {{exam_url}} (the mock test "
        "page), {{premium_url}}, {{preferences_url}}."
    ),
    "subject": "Your {{exam_code}} readiness: {{readiness_percent}}",
    "body_html": (
        "<h1>{{readiness_label}}: {{readiness_percent}}</h1>"
        "<p>Hi {{user_name}}, here's how your {{exam_code}} readiness check went: {{score_line}}.</p>"
        "<h2>By exam domain</h2><ul>{{domain_lines}}</ul>"
        "<p>Your weakest area right now is <strong>{{weakest_domain}}</strong>, so start there.</p>"
        "{{next_step}}"
        '<a class="btn" href="{{result_url}}">See your result</a>'
        '<p class="small">You can take the readiness check again on {{next_check_on}}. '
        '<a href="{{preferences_url}}">Email preferences</a>.</p>'
    ),
}


def upgrade() -> None:
    op.create_table(
        "mock_readiness_attempts",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("pack_id", sa.Uuid(), sa.ForeignKey("mock_test_packs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("deadline_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("question_ids", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("answers", sa.JSON(), nullable=False, server_default="{}"),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("total", sa.Integer(), nullable=True),
        sa.Column("percent", sa.Integer(), nullable=True),
        sa.Column("domain_results", sa.JSON(), nullable=True),
        sa.Column("emailed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_mock_readiness_user_pack", "mock_readiness_attempts", ["user_id", "pack_id", "started_at"])
    op.create_index("ix_mock_readiness_attempts_pack_id", "mock_readiness_attempts", ["pack_id"])
    op.create_index(
        "uq_mock_readiness_open",
        "mock_readiness_attempts",
        ["user_id", "pack_id"],
        unique=True,
        postgresql_where=sa.text("submitted_at IS NULL"),
    )

    op.create_table(
        "mock_tutor_messages",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("attempt_id", sa.Uuid(), sa.ForeignKey("mock_attempts.id", ondelete="CASCADE"), nullable=False),
        sa.Column("question_id", sa.Uuid(), sa.ForeignKey("mock_questions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("answer", sa.Text(), nullable=False),
        sa.Column("provider_name", sa.String(255), nullable=True),
        sa.Column("input_tokens", sa.Integer(), nullable=True),
        sa.Column("output_tokens", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("attempt_id", "question_id", name="uq_mock_tutor_attempt_question"),
    )
    op.create_index("ix_mock_tutor_user_created", "mock_tutor_messages", ["user_id", "created_at"])

    op.create_table(
        "mock_study_matches",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("pack_id", sa.Uuid(), sa.ForeignKey("mock_test_packs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("domain", sa.String(255), nullable=False),
        sa.Column("lessons", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("matched_by", sa.String(16), nullable=False, server_default="ai"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("pack_id", "domain", name="uq_mock_study_match"),
    )

    conn = op.get_bind()
    exists = conn.scalar(sa.text("SELECT 1 FROM email_triggers WHERE key = :k"), {"k": TRIGGER["key"]})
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

    _swap_feature(conn, OLD_FEATURE, NEW_FEATURE)


def _swap_feature(conn, old: str, new: str) -> None:
    row = conn.execute(sa.text("SELECT id, features FROM subscription_plan_definitions WHERE plan = 'PREMIUM'")).first()
    if row is None:
        return
    features = row[1] if isinstance(row[1], list) else json.loads(row[1] or "[]")
    if old not in features:
        return
    features = [new if f == old else f for f in features]
    conn.execute(
        sa.text("UPDATE subscription_plan_definitions SET features = :f WHERE id = :id"),
        {"f": json.dumps(features), "id": row[0]},
    )


def downgrade() -> None:
    conn = op.get_bind()
    _swap_feature(conn, NEW_FEATURE, OLD_FEATURE)
    op.execute(sa.text("DELETE FROM email_triggers WHERE key = :k").bindparams(k=TRIGGER["key"]))
    op.drop_table("mock_study_matches")
    op.drop_index("ix_mock_tutor_user_created", "mock_tutor_messages")
    op.drop_table("mock_tutor_messages")
    op.drop_index("uq_mock_readiness_open", "mock_readiness_attempts")
    op.drop_index("ix_mock_readiness_attempts_pack_id", "mock_readiness_attempts")
    op.drop_index("ix_mock_readiness_user_pack", "mock_readiness_attempts")
    op.drop_table("mock_readiness_attempts")
