"""add jobs and student profiles

Revision ID: a1c3e5f7b9d1
Revises: f2a7c4e1b9d3
Create Date: 2026-07-09 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a1c3e5f7b9d1'
down_revision: Union[str, Sequence[str], None] = 'f2a7c4e1b9d3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'job_opportunities',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('slug', sa.String(length=255), nullable=False),
        sa.Column('company_name', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('location', sa.String(length=255), nullable=True),
        sa.Column(
            'employment_type',
            sa.Enum(
                'FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE',
                name='job_employment_type',
            ),
            nullable=False,
        ),
        sa.Column(
            'apply_method',
            sa.Enum('EXTERNAL_LINK', 'EMAIL', name='job_apply_method'),
            nullable=False,
        ),
        sa.Column('apply_url', sa.String(length=1024), nullable=True),
        sa.Column('apply_email', sa.String(length=255), nullable=True),
        sa.Column('status', sa.Enum('DRAFT', 'PUBLISHED', name='job_status'), nullable=False),
        sa.Column('category_id', sa.Uuid(), nullable=True),
        sa.Column('posted_by_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['category_id'], ['categories.id']),
        sa.ForeignKeyConstraint(['posted_by_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_job_opportunities_slug'), 'job_opportunities', ['slug'], unique=True)

    op.create_table(
        'job_tags',
        sa.Column('job_id', sa.Uuid(), nullable=False),
        sa.Column('tag_id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['job_id'], ['job_opportunities.id']),
        sa.ForeignKeyConstraint(['tag_id'], ['tags.id']),
        sa.PrimaryKeyConstraint('job_id', 'tag_id'),
    )

    op.create_table(
        'student_profiles',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('headline', sa.String(length=255), nullable=True),
        sa.Column('resume_url', sa.String(length=1024), nullable=True),
        sa.Column('resume_file_name', sa.String(length=255), nullable=True),
        sa.Column('linkedin_url', sa.String(length=1024), nullable=True),
        sa.Column('portfolio_url', sa.String(length=1024), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id'),
    )
    op.create_index(
        op.f('ix_student_profiles_user_id'), 'student_profiles', ['user_id'], unique=True
    )

    op.create_table(
        'student_profile_skills',
        sa.Column('student_profile_id', sa.Uuid(), nullable=False),
        sa.Column('tag_id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['student_profile_id'], ['student_profiles.id']),
        sa.ForeignKeyConstraint(['tag_id'], ['tags.id']),
        sa.PrimaryKeyConstraint('student_profile_id', 'tag_id'),
    )


def downgrade() -> None:
    op.drop_table('student_profile_skills')
    op.drop_index(op.f('ix_student_profiles_user_id'), table_name='student_profiles')
    op.drop_table('student_profiles')
    op.drop_table('job_tags')
    op.drop_index(op.f('ix_job_opportunities_slug'), table_name='job_opportunities')
    op.drop_table('job_opportunities')
    sa.Enum(name='job_status').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='job_apply_method').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='job_employment_type').drop(op.get_bind(), checkfirst=True)
