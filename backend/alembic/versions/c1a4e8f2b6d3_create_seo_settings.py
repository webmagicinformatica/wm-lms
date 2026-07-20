"""create seo settings

Revision ID: c1a4e8f2b6d3
Revises: c3d7f8a1b4e6
Create Date: 2026-07-20 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c1a4e8f2b6d3'
down_revision: Union[str, Sequence[str], None] = 'c3d7f8a1b4e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

DEFAULT_ROBOTS_TXT = "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\n"


def upgrade() -> None:
    op.create_table(
        'seo_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('robots_txt', sa.Text(), nullable=False, server_default=DEFAULT_ROBOTS_TXT),
        sa.Column('sitemap_include_courses', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('sitemap_include_classrooms', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('sitemap_include_learning_paths', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('sitemap_include_certifications', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('sitemap_include_blog', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('head_scripts', sa.Text(), nullable=False, server_default=''),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('seo_settings')
