"""Buy a whole career path once (CP-01).

learning_paths.price (null = not sold), orders.learning_path_id, and
order_courses: the courses a path order gives, with the amount paid for each.

Revision ID: c4f1a7d9e2b6
Revises: c7e3a9d1f5b2
"""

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


def downgrade() -> None:
    op.drop_table("order_courses")
    op.drop_index("ix_orders_learning_path_id", table_name="orders")
    op.drop_constraint("fk_orders_learning_path_id", "orders", type_="foreignkey")
    op.drop_column("orders", "learning_path_id")
    op.drop_column("learning_paths", "price")
