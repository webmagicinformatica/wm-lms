"""Buy a whole career path once (CP-01).

learning_paths.price (null = not sold), orders.learning_path_id, and
order_courses: the courses a path order gives, with the amount paid for each.
order_credits: which earlier orders its discount came from. orders.note: what an
admin has to check. Plus the "your course has opened" email.

Revision ID: c4f1a7d9e2b6
Revises: c7e3a9d1f5b2
"""

import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "c4f1a7d9e2b6"
down_revision: Union[str, Sequence[str], None] = "c7e3a9d1f5b2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("learning_paths", sa.Column("price", sa.Numeric(10, 2), nullable=True))
    op.add_column("orders", sa.Column("learning_path_id", sa.Uuid(), nullable=True))
    op.create_foreign_key("fk_orders_learning_path_id", "orders", "learning_paths", ["learning_path_id"], ["id"])
    op.create_index("ix_orders_learning_path_id", "orders", ["learning_path_id"])
    op.create_table(
        "order_courses",
        sa.Column("order_id", sa.Uuid(), sa.ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("course_id", sa.Uuid(), sa.ForeignKey("courses.id"), primary_key=True),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("amount", sa.Numeric(10, 2), nullable=False, server_default="0"),
    )
    op.create_index("ix_order_courses_course_id", "order_courses", ["course_id"])
    op.create_table(
        "order_credits",
        sa.Column("order_id", sa.Uuid(), sa.ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("source_order_id", sa.Uuid(), sa.ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("amount", sa.Numeric(10, 2), nullable=False),
    )
    op.create_index("ix_order_credits_source_order_id", "order_credits", ["source_order_id"])
    op.add_column("orders", sa.Column("note", sa.Text(), nullable=True))
    op.get_bind().execute(
        sa.text(
            "INSERT INTO email_triggers (id, key, label, description, is_enabled, subject, body_html, updated_at) "
            "VALUES (:id, 'owned_course_opened', 'Course opened (already theirs)', :description, true, "
            "'{{course_title}} is open, and it''s already yours', :body, now()) ON CONFLICT (key) DO NOTHING"
        ),
        {
            "id": uuid.uuid4(),
            "description": "Sent once when a coming-soon course is published, to learners who already have it, "
            "for example from buying its career path.",
            "body": "<h1>{{course_title}} is open</h1><p>Hi {{user_name}}, this course was coming soon when it was "
            "added to your courses. It is open now, and there is nothing more to pay.</p>"
            '<p><a class="btn" href="{{course_url}}">Start the course</a></p>',
        },
    )


def downgrade() -> None:
    op.execute("DELETE FROM email_triggers WHERE key = 'owned_course_opened'")
    op.drop_column("orders", "note")
    op.drop_table("order_credits")
    op.drop_table("order_courses")
    op.drop_index("ix_orders_learning_path_id", table_name="orders")
    op.drop_constraint("fk_orders_learning_path_id", "orders", type_="foreignkey")
    op.drop_column("orders", "learning_path_id")
    op.drop_column("learning_paths", "price")
