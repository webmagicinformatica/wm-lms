"""add classroom marketing copy, testimonials, companies, and lead form builder

Revision ID: 4863d645ef69
Revises: c4e8a1f6b9d3
Create Date: 2026-07-12 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '4863d645ef69'
down_revision: Union[str, Sequence[str], None] = 'c4e8a1f6b9d3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


_LIST_STR_COLUMNS = ('highlights', 'who_this_is_for', 'prerequisites', 'skills_covered')
_LIST_DICT_COLUMNS = (
    'hero_stats',
    'market_stats',
    'batch_profile',
    'career_support_features',
    'faqs',
)


def upgrade() -> None:
    op.add_column('classrooms', sa.Column('duration_text', sa.String(length=100), nullable=True))
    op.add_column('classrooms', sa.Column('rating', sa.Numeric(2, 1), nullable=True))
    op.add_column('classrooms', sa.Column('rating_count', sa.Integer(), nullable=True))
    op.add_column('classrooms', sa.Column('learners_count', sa.Integer(), nullable=True))

    for column in (*_LIST_STR_COLUMNS, *_LIST_DICT_COLUMNS):
        op.add_column(
            'classrooms',
            sa.Column(column, sa.JSON(), nullable=False, server_default='[]'),
        )
        op.alter_column('classrooms', column, server_default=None)

    op.add_column('classrooms', sa.Column('financing_note', sa.Text(), nullable=True))
    op.add_column('classrooms', sa.Column('installment_amount', sa.Numeric(10, 2), nullable=True))
    op.add_column('classrooms', sa.Column('installment_months', sa.Integer(), nullable=True))
    op.add_column('classrooms', sa.Column('brochure_file_url', sa.String(length=1024), nullable=True))
    op.add_column('classrooms', sa.Column('brochure_file_name', sa.String(length=255), nullable=True))

    op.create_table(
        'classroom_testimonials',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('classroom_id', sa.Uuid(), nullable=False),
        sa.Column('author_name', sa.String(length=255), nullable=False),
        sa.Column('author_title', sa.String(length=255), nullable=True),
        sa.Column('author_company', sa.String(length=255), nullable=True),
        sa.Column('photo_url', sa.String(length=1024), nullable=True),
        sa.Column('quote', sa.Text(), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['classroom_id'], ['classrooms.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    company_kind_enum = sa.Enum('HIRING_PARTNER', 'FINANCING_PARTNER', name='company_kind')
    op.create_table(
        'companies',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('slug', sa.String(length=255), nullable=False),
        sa.Column('kind', company_kind_enum, nullable=False),
        sa.Column('logo_url', sa.String(length=1024), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('slug', 'kind', name='uq_company_slug_kind'),
    )
    op.create_index(op.f('ix_companies_slug'), 'companies', ['slug'])

    op.create_table(
        'classroom_companies',
        sa.Column('classroom_id', sa.Uuid(), nullable=False),
        sa.Column('company_id', sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(['classroom_id'], ['classrooms.id']),
        sa.ForeignKeyConstraint(['company_id'], ['companies.id']),
        sa.PrimaryKeyConstraint('classroom_id', 'company_id'),
    )

    op.create_table(
        'lead_forms',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    lead_field_type_enum = sa.Enum(
        'TEXT', 'EMAIL', 'PHONE', 'TEXTAREA', 'SELECT', 'CHECKBOX', name='lead_field_type'
    )
    op.create_table(
        'lead_form_fields',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('lead_form_id', sa.Uuid(), nullable=False),
        sa.Column('label', sa.String(length=255), nullable=False),
        sa.Column('field_key', sa.String(length=100), nullable=False),
        sa.Column('field_type', lead_field_type_enum, nullable=False),
        sa.Column('required', sa.Boolean(), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.Column('options', sa.JSON(), nullable=True),
        sa.ForeignKeyConstraint(['lead_form_id'], ['lead_forms.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'lead_submissions',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('lead_form_id', sa.Uuid(), nullable=False),
        sa.Column('classroom_id', sa.Uuid(), nullable=True),
        sa.Column('data', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['lead_form_id'], ['lead_forms.id']),
        sa.ForeignKeyConstraint(['classroom_id'], ['classrooms.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    op.add_column('classrooms', sa.Column('lead_form_id', sa.Uuid(), nullable=True))
    op.create_foreign_key(
        'fk_classrooms_lead_form_id', 'classrooms', 'lead_forms', ['lead_form_id'], ['id']
    )


def downgrade() -> None:
    op.drop_constraint('fk_classrooms_lead_form_id', 'classrooms', type_='foreignkey')
    op.drop_column('classrooms', 'lead_form_id')

    op.drop_table('lead_submissions')
    op.drop_table('lead_form_fields')
    op.drop_table('lead_forms')
    sa.Enum(name='lead_field_type').drop(op.get_bind(), checkfirst=True)

    op.drop_table('classroom_companies')
    op.drop_index(op.f('ix_companies_slug'), table_name='companies')
    op.drop_table('companies')
    sa.Enum(name='company_kind').drop(op.get_bind(), checkfirst=True)

    op.drop_table('classroom_testimonials')

    for column in (
        'brochure_file_name',
        'brochure_file_url',
        'installment_months',
        'installment_amount',
        'financing_note',
        *_LIST_DICT_COLUMNS,
        *_LIST_STR_COLUMNS,
        'learners_count',
        'rating_count',
        'rating',
        'duration_text',
    ):
        op.drop_column('classrooms', column)
