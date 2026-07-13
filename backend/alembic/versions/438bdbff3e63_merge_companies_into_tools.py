"""merge companies into tools

Folds the Company model (hiring/financing partner logos) into Tool, adding
HIRING_PARTNER/FINANCING_PARTNER to the tool_kind enum alongside TOOL/CERT.
Existing companies rows move into tools (logo_url -> icon_url) and
classroom_companies rows move into classroom_tools, then the old
companies/classroom_companies tables and company_kind enum are dropped.

Revision ID: 438bdbff3e63
Revises: a9d4f2c7e1b8
Create Date: 2026-07-12 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '438bdbff3e63'
down_revision: Union[str, Sequence[str], None] = 'a9d4f2c7e1b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Postgres can't add enum values inside the migration's normal
    # transaction and then use them in the same transaction, so run the
    # ALTER TYPE statements in their own autocommit block.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE tool_kind ADD VALUE IF NOT EXISTS 'HIRING_PARTNER'")
        op.execute("ALTER TYPE tool_kind ADD VALUE IF NOT EXISTS 'FINANCING_PARTNER'")

    op.execute(
        """
        INSERT INTO tools (id, name, slug, kind, icon_url)
        SELECT id, LEFT(name, 150), LEFT(slug, 150), kind::text::tool_kind, logo_url
        FROM companies
        """
    )
    op.execute(
        """
        INSERT INTO classroom_tools (classroom_id, tool_id)
        SELECT classroom_id, company_id FROM classroom_companies
        """
    )

    op.drop_table('classroom_companies')
    op.drop_index(op.f('ix_companies_slug'), table_name='companies')
    op.drop_table('companies')
    op.execute('DROP TYPE company_kind')


def downgrade() -> None:
    # tool_kind enum values can't be dropped in Postgres, so HIRING_PARTNER/
    # FINANCING_PARTNER stay defined on the type even after downgrade -- the
    # data itself is fully restored below.
    company_kind_enum = sa.Enum('HIRING_PARTNER', 'FINANCING_PARTNER', name='company_kind')
    company_kind_enum.create(op.get_bind(), checkfirst=True)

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

    op.execute(
        """
        INSERT INTO companies (id, name, slug, kind, logo_url)
        SELECT id, name, slug, kind::text::company_kind, icon_url
        FROM tools
        WHERE kind IN ('HIRING_PARTNER', 'FINANCING_PARTNER')
        """
    )
    op.execute(
        """
        INSERT INTO classroom_companies (classroom_id, company_id)
        SELECT classroom_id, tool_id FROM classroom_tools
        WHERE tool_id IN (
            SELECT id FROM tools WHERE kind IN ('HIRING_PARTNER', 'FINANCING_PARTNER')
        )
        """
    )
    op.execute(
        """
        DELETE FROM classroom_tools WHERE tool_id IN (
            SELECT id FROM tools WHERE kind IN ('HIRING_PARTNER', 'FINANCING_PARTNER')
        )
        """
    )
    op.execute("DELETE FROM tools WHERE kind IN ('HIRING_PARTNER', 'FINANCING_PARTNER')")
