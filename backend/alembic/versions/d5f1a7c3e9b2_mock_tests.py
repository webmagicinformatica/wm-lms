"""mock tests: packs per certification, exams, questions, timed attempts;
orders.mock_test_pack_id for pack purchases

Revision ID: d5f1a7c3e9b2
Revises: c4e8a1f3d6b9
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "d5f1a7c3e9b2"
down_revision = "c4e8a1f3d6b9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "mock_test_packs",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("certification_id", sa.Uuid(), sa.ForeignKey("certifications.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("exam_code", sa.String(50), nullable=False),
        sa.Column("price", sa.Numeric(10, 2), nullable=False, server_default="499"),
        sa.Column("currency", sa.String(3), nullable=False, server_default="INR"),
        sa.Column("duration_minutes", sa.Integer(), nullable=False),
        sa.Column("pass_percent", sa.Integer(), nullable=False, server_default="72"),
        sa.Column("domains", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_table(
        "mock_exams",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("pack_id", sa.Uuid(), sa.ForeignKey("mock_test_packs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("order", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_index("ix_mock_exams_pack_id", "mock_exams", ["pack_id"])
    op.create_table(
        "mock_questions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("exam_id", sa.Uuid(), sa.ForeignKey("mock_exams.id", ondelete="CASCADE"), nullable=False),
        sa.Column("order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("type", sa.String(16), nullable=False, server_default="single"),
        sa.Column("choose", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("domain", sa.String(255), nullable=True),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("options", sa.JSON(), nullable=False),
        sa.Column("correct", sa.JSON(), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=True),
        sa.Column("references", sa.JSON(), nullable=False, server_default="[]"),
    )
    op.create_index("ix_mock_questions_exam_id", "mock_questions", ["exam_id"])
    op.create_table(
        "mock_attempts",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("exam_id", sa.Uuid(), sa.ForeignKey("mock_exams.id", ondelete="CASCADE"), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deadline_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("answers", sa.JSON(), nullable=False, server_default="{}"),
        sa.Column("flagged", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("total", sa.Integer(), nullable=True),
        sa.Column("percent", sa.Integer(), nullable=True),
        sa.Column("passed", sa.Boolean(), nullable=True),
        sa.Column("domain_results", sa.JSON(), nullable=True),
    )
    op.create_index("ix_mock_attempts_user_id", "mock_attempts", ["user_id"])
    op.create_index("ix_mock_attempts_exam_id", "mock_attempts", ["exam_id"])
    op.add_column("orders", sa.Column("mock_test_pack_id", sa.Uuid(), sa.ForeignKey("mock_test_packs.id"), nullable=True))
    op.create_index("ix_orders_mock_test_pack_id", "orders", ["mock_test_pack_id"])


def downgrade() -> None:
    op.drop_index("ix_orders_mock_test_pack_id", "orders")
    op.drop_column("orders", "mock_test_pack_id")
    op.drop_table("mock_attempts")
    op.drop_table("mock_questions")
    op.drop_table("mock_exams")
    op.drop_table("mock_test_packs")
