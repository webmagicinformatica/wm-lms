"""create site features switches

Revision ID: e7b3c9d1f5a2
Revises: a4f1c8e6b2d9
Create Date: 2026-11-14 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e7b3c9d1f5a2'
down_revision: Union[str, Sequence[str], None] = 'a4f1c8e6b2d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Defaults keep the site exactly as it is today; the admin flips the
    # switches from Admin > Site features.
    op.create_table(
        'site_features',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('live_training_enabled', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('subscriptions_enabled', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('all_courses_free', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('site_features')
