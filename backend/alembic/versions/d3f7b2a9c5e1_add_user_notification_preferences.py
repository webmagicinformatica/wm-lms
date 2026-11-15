"""users: per-student notification preferences

Lets a student choose, from My Profile > Notifications, which of the
notifications the platform actually sends reach them: study reminders (push
and/or the email fallback), new-course announcements (push) and admin
announcements (push). Everything defaults to on, which matches what every
existing account received before this.

Revision ID: d3f7b2a9c5e1
Revises: c8e4a2f6b1d9
Create Date: 2026-11-15 18:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "d3f7b2a9c5e1"
down_revision: Union[str, None] = "c8e4a2f6b1d9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

COLUMNS = (
    "notify_reminders_push",
    "notify_reminders_email",
    "notify_new_courses_push",
    "notify_announcements_push",
)


def upgrade() -> None:
    for name in COLUMNS:
        op.add_column("users", sa.Column(name, sa.Boolean(), nullable=False, server_default=sa.true()))


def downgrade() -> None:
    for name in reversed(COLUMNS):
        op.drop_column("users", name)
