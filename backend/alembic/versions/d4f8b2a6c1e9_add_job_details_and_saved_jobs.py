"""add job details (work mode, salary, experience, logo) and saved jobs

Revision ID: d4f8b2a6c1e9
Revises: b3e6d1c9a4f7
Create Date: 2026-07-25 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd4f8b2a6c1e9'
down_revision: Union[str, Sequence[str], None] = 'b3e6d1c9a4f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    job_work_mode = sa.Enum('REMOTE', 'HYBRID', 'ONSITE', name='job_work_mode')
    job_work_mode.create(op.get_bind())
    op.add_column(
        'job_opportunities',
        sa.Column('work_mode', job_work_mode, nullable=False, server_default='ONSITE'),
    )
    op.alter_column('job_opportunities', 'work_mode', server_default=None)
    op.add_column('job_opportunities', sa.Column('logo_url', sa.String(length=1024), nullable=True))
    op.add_column('job_opportunities', sa.Column('salary_min', sa.Numeric(precision=10, scale=2), nullable=True))
    op.add_column('job_opportunities', sa.Column('salary_max', sa.Numeric(precision=10, scale=2), nullable=True))
    op.add_column(
        'job_opportunities',
        sa.Column('salary_currency', sa.String(length=3), nullable=False, server_default='INR'),
    )
    op.alter_column('job_opportunities', 'salary_currency', server_default=None)
    op.add_column('job_opportunities', sa.Column('experience_min_years', sa.Integer(), nullable=True))
    op.add_column('job_opportunities', sa.Column('experience_max_years', sa.Integer(), nullable=True))

    op.create_table(
        'saved_jobs',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('job_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['job_id'], ['job_opportunities.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'job_id', name='uq_saved_job_user_job'),
    )


def downgrade() -> None:
    op.drop_table('saved_jobs')
    op.drop_column('job_opportunities', 'experience_max_years')
    op.drop_column('job_opportunities', 'experience_min_years')
    op.drop_column('job_opportunities', 'salary_currency')
    op.drop_column('job_opportunities', 'salary_max')
    op.drop_column('job_opportunities', 'salary_min')
    op.drop_column('job_opportunities', 'logo_url')
    op.drop_column('job_opportunities', 'work_mode')
    sa.Enum(name='job_work_mode').drop(op.get_bind(), checkfirst=True)
