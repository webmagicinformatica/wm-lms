"""add certificate_enabled to courses and classrooms

Revision ID: e2f6a9c3d7b1
Revises: d6f527ee389d
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e2f6a9c3d7b1'
down_revision: Union[str, Sequence[str], None] = 'd6f527ee389d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'courses',
        sa.Column('certificate_enabled', sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.alter_column('courses', 'certificate_enabled', server_default=None)

    op.add_column(
        'classrooms',
        sa.Column('certificate_enabled', sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.alter_column('classrooms', 'certificate_enabled', server_default=None)


def downgrade() -> None:
    op.drop_column('classrooms', 'certificate_enabled')
    op.drop_column('courses', 'certificate_enabled')
