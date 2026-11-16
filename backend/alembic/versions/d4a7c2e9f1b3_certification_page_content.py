"""certification page content: exam facts, domains, readiness checklist,
faqs, and per-course prep-plan stage label

Revision ID: d4a7c2e9f1b3
Revises: b8e3d1f5a2c7
Create Date: 2026-11-16 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd4a7c2e9f1b3'
down_revision: Union[str, Sequence[str], None] = 'b8e3d1f5a2c7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('certifications', sa.Column('exam_duration', sa.String(length=100), nullable=True))
    op.add_column('certifications', sa.Column('exam_questions', sa.String(length=150), nullable=True))
    op.add_column('certifications', sa.Column('exam_fee', sa.String(length=100), nullable=True))
    op.add_column('certifications', sa.Column('exam_delivery', sa.String(length=150), nullable=True))
    op.add_column('certifications', sa.Column('official_url', sa.String(length=1024), nullable=True))
    op.add_column('certifications', sa.Column('facts_checked_on', sa.Date(), nullable=True))
    op.add_column('certifications', sa.Column('practice_target_percent', sa.Integer(), nullable=True))
    op.add_column(
        'certifications',
        sa.Column('no_coding', sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    for column in ('exam_domains', 'readiness_items', 'faqs'):
        op.add_column(
            'certifications',
            sa.Column(column, sa.JSON(), nullable=False, server_default='[]'),
        )
        op.alter_column('certifications', column, server_default=None)
    op.add_column('certifications', sa.Column('readiness_threshold', sa.Integer(), nullable=True))
    op.add_column('certification_courses', sa.Column('stage', sa.String(length=120), nullable=True))


def downgrade() -> None:
    op.drop_column('certification_courses', 'stage')
    for column in (
        'readiness_threshold',
        'faqs',
        'readiness_items',
        'exam_domains',
        'no_coding',
        'practice_target_percent',
        'facts_checked_on',
        'official_url',
        'exam_delivery',
        'exam_fee',
        'exam_questions',
        'exam_duration',
    ):
        op.drop_column('certifications', column)
