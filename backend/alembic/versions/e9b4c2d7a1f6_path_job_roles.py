"""Jobs a learning path / certification prepares you for (PATH-08, PATH-09).

Adds job_roles (JSON list of {title, summary, experience}) and job_keywords
(JSON list of lowercase strings, matched against job titles on the board) to
learning_paths and certifications. Both default to an empty list.

Revision ID: e9b4c2d7a1f6
Revises: d7a3c9e1f5b2
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "e9b4c2d7a1f6"
down_revision: Union[str, Sequence[str], None] = "d7a3c9e1f5b2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = ("learning_paths", "certifications")
COLUMNS = ("job_roles", "job_keywords")


def upgrade() -> None:
    for table in TABLES:
        for column in COLUMNS:
            op.add_column(table, sa.Column(column, sa.JSON(), nullable=False, server_default=sa.text("'[]'")))


def downgrade() -> None:
    for table in TABLES:
        for column in reversed(COLUMNS):
            op.drop_column(table, column)
