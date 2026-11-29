"""job assessments (AI-generated per job) and learner attempts;
assistant_messages can belong to a job (job-prep coach)

Revision ID: d8b4e2f6a0c9
Revises: c7f3a9e1b5d4
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "d8b4e2f6a0c9"
down_revision = "c7f3a9e1b5d4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "job_assessments",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("job_opportunities.id", ondelete="CASCADE"), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="pending"),
        sa.Column("questions", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("interview_questions", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("prep_tips", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("generated_by", sa.String(200), nullable=True),
        sa.Column("error", sa.Text(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_job_assessments_job_id", "job_assessments", ["job_id"], unique=True)
    op.create_table(
        "job_assessment_attempts",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("job_opportunities.id", ondelete="CASCADE"), nullable=False),
        sa.Column("answers", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("total", sa.Integer(), nullable=False),
        sa.Column("percent", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_job_assessment_attempts_user_id", "job_assessment_attempts", ["user_id"])
    op.create_index("ix_job_assessment_attempts_job_id", "job_assessment_attempts", ["job_id"])
    op.alter_column("assistant_messages", "course_id", nullable=True)
    op.add_column(
        "assistant_messages",
        sa.Column("job_id", sa.Uuid(), sa.ForeignKey("job_opportunities.id", ondelete="CASCADE"), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("assistant_messages", "job_id")
    op.alter_column("assistant_messages", "course_id", nullable=False)
    op.drop_table("job_assessment_attempts")
    op.drop_table("job_assessments")
