"""Lab page: a learner's step and clean-up ticks (LU-02).

New table lab_checklists, one row per (user, lab), with the ticked step keys and clean-up keys as JSON lists.
Ticks are not progress (that stays lab_progress).

Revision ID: 7c4e1a9d2b6f
Revises: 2aaf6cab82e5
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "7c4e1a9d2b6f"
down_revision: Union[str, Sequence[str], None] = "2aaf6cab82e5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "lab_checklists",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("lab_id", sa.Uuid(), nullable=False),
        sa.Column("steps", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("cleanup", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["lab_id"], ["labs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "lab_id", name="uq_lab_checklists_user_lab"),
    )
    op.create_index("ix_lab_checklists_user_id", "lab_checklists", ["user_id"])
    op.create_index("ix_lab_checklists_lab_id", "lab_checklists", ["lab_id"])


def downgrade() -> None:
    op.drop_index("ix_lab_checklists_lab_id", table_name="lab_checklists")
    op.drop_index("ix_lab_checklists_user_id", table_name="lab_checklists")
    op.drop_table("lab_checklists")
