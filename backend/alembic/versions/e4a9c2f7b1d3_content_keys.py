"""Stable content keys on lessons and labs (P10-02)

A nullable `key` (e.g. "core-git.01", "azure-foundation.lab-setup") that importers match on instead of the
title. Unique where set; NULLs are allowed (and are distinct in a Postgres unique index), so existing rows
stay NULL: keys are filled by the importers, not backfilled here.

Revision ID: e4a9c2f7b1d3
Revises: d8b3f6a2c9e4
Create Date: 2026-12-19
"""

import sqlalchemy as sa
from alembic import op

revision = "e4a9c2f7b1d3"
down_revision = "d8b3f6a2c9e4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("lessons", sa.Column("key", sa.String(128), nullable=True))
    op.create_index("ix_lessons_key", "lessons", ["key"], unique=True)
    op.add_column("labs", sa.Column("key", sa.String(128), nullable=True))
    op.create_index("ix_labs_key", "labs", ["key"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_labs_key", table_name="labs")
    op.drop_column("labs", "key")
    op.drop_index("ix_lessons_key", table_name="lessons")
    op.drop_column("lessons", "key")
