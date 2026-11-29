"""Course reviews (P5-09): one 1-5 star rating and short review per learner per course

- course_reviews: asked for once a learner completes every lesson of a
  course; PENDING until an admin approves it in Admin > Ratings & Reviews,
  then shown on the course page with the course's average.

Revision ID: f1c5a7d3e9b2
Revises: f1c3a5e7b9d2
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "f1c5a7d3e9b2"
down_revision = "f1c3a5e7b9d2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    status = postgresql.ENUM("PENDING", "APPROVED", "HIDDEN", name="course_review_status", create_type=False)
    status.create(op.get_bind(), checkfirst=True)
    op.create_table(
        "course_reviews",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("course_id", sa.Uuid(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False),
        sa.Column("review", sa.Text(), nullable=True),
        sa.Column("status", status, nullable=False, server_default="PENDING"),
        sa.Column("moderated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "course_id", name="uq_course_review_user_course"),
        sa.CheckConstraint("rating BETWEEN 1 AND 5", name="ck_course_review_rating_range"),
    )
    op.create_index("ix_course_reviews_user_id", "course_reviews", ["user_id"])
    op.create_index("ix_course_reviews_status", "course_reviews", ["status"])
    op.create_index("ix_course_reviews_course_status", "course_reviews", ["course_id", "status"])


def downgrade() -> None:
    op.drop_index("ix_course_reviews_course_status", table_name="course_reviews")
    op.drop_index("ix_course_reviews_status", table_name="course_reviews")
    op.drop_index("ix_course_reviews_user_id", table_name="course_reviews")
    op.drop_table("course_reviews")
    postgresql.ENUM(name="course_review_status").drop(op.get_bind(), checkfirst=True)
