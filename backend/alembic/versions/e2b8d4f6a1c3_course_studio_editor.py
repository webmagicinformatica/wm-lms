"""AI course studio in the course editor (Phase 8b): job kind, section, item mode, Improve proposal

Revision ID: e2b8d4f6a1c3
Revises: d9e3b7a1c5f2
Create Date: 2026-12-13
"""

import sqlalchemy as sa

from alembic import op

revision = "e2b8d4f6a1c3"
down_revision = "d9e3b7a1c5f2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # "course" (from a topic), "section" (Add section with AI) or "editor"
    # (one per course, holding actions started in the course editor).
    op.add_column("course_gen_jobs", sa.Column("kind", sa.String(10), nullable=False, server_default="course"))
    op.add_column(
        "course_gen_jobs",
        sa.Column("section_id", sa.Uuid(), sa.ForeignKey("sections.id", ondelete="SET NULL"), nullable=True),
    )
    # Section jobs: whether the outline should include a hands-on lab.
    op.add_column(
        "course_gen_jobs", sa.Column("include_lab", sa.Boolean(), nullable=False, server_default=sa.false())
    )
    op.create_index("ix_course_gen_jobs_course_kind", "course_gen_jobs", ["course_id", "kind"])
    # "create", "fill", "video" or "improve".
    op.add_column("course_gen_items", sa.Column("mode", sa.String(10), nullable=False, server_default="create"))
    op.add_column("course_gen_items", sa.Column("proposal_md", sa.Text(), nullable=True))
    # Section job items get their lesson when it is written.
    op.alter_column("course_gen_items", "lesson_id", existing_type=sa.Uuid(), nullable=True)
    op.create_index("ix_course_gen_items_lesson", "course_gen_items", ["lesson_id"])


def downgrade() -> None:
    op.drop_index("ix_course_gen_items_lesson", table_name="course_gen_items")
    op.drop_column("course_gen_items", "proposal_md")
    op.drop_column("course_gen_items", "mode")
    op.drop_index("ix_course_gen_jobs_course_kind", table_name="course_gen_jobs")
    op.drop_column("course_gen_jobs", "include_lab")
    op.drop_column("course_gen_jobs", "section_id")
    op.drop_column("course_gen_jobs", "kind")
