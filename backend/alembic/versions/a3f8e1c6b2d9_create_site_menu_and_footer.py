"""create menu items and footer settings/columns/links

Revision ID: a3f8e1c6b2d9
Revises: 53597256a60a
Create Date: 2026-07-13 00:00:00.000000

"""
import uuid
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a3f8e1c6b2d9'
down_revision: Union[str, Sequence[str], None] = '53597256a60a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'menu_items',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('parent_id', sa.Uuid(), nullable=True),
        sa.Column('label', sa.String(length=100), nullable=False),
        sa.Column('href', sa.String(length=255), nullable=True),
        sa.Column('icon_key', sa.String(length=50), nullable=True),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['parent_id'], ['menu_items.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'footer_settings',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('tagline', sa.String(length=255), nullable=False),
        sa.Column('copyright_text', sa.String(length=255), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'footer_columns',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('settings_id', sa.Uuid(), nullable=False),
        sa.Column('title', sa.String(length=100), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['settings_id'], ['footer_settings.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'footer_links',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('column_id', sa.Uuid(), nullable=False),
        sa.Column('label', sa.String(length=100), nullable=False),
        sa.Column('href', sa.String(length=255), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['column_id'], ['footer_columns.id']),
        sa.PrimaryKeyConstraint('id'),
    )

    # Seed with the content that was previously hardcoded in site-nav.tsx /
    # site-footer.tsx, so switching to admin-managed menu/footer doesn't
    # blank out the live site.
    menu_items = sa.table(
        'menu_items',
        sa.column('id', sa.Uuid()),
        sa.column('parent_id', sa.Uuid()),
        sa.column('label', sa.String()),
        sa.column('href', sa.String()),
        sa.column('icon_key', sa.String()),
        sa.column('order', sa.Integer()),
    )
    footer_settings = sa.table(
        'footer_settings',
        sa.column('id', sa.Uuid()),
        sa.column('tagline', sa.String()),
        sa.column('copyright_text', sa.String()),
    )
    footer_columns = sa.table(
        'footer_columns',
        sa.column('id', sa.Uuid()),
        sa.column('settings_id', sa.Uuid()),
        sa.column('title', sa.String()),
        sa.column('order', sa.Integer()),
    )
    footer_links = sa.table(
        'footer_links',
        sa.column('id', sa.Uuid()),
        sa.column('column_id', sa.Uuid()),
        sa.column('label', sa.String()),
        sa.column('href', sa.String()),
        sa.column('order', sa.Integer()),
    )

    learn_id = uuid.uuid4()
    op.bulk_insert(
        menu_items,
        [
            {'id': uuid.uuid4(), 'parent_id': None, 'label': 'Home', 'href': '/', 'icon_key': 'home', 'order': 0},
            {'id': learn_id, 'parent_id': None, 'label': 'Learn', 'href': None, 'icon_key': 'book-open', 'order': 1},
            {'id': uuid.uuid4(), 'parent_id': None, 'label': 'Pricing', 'href': '/pricing', 'icon_key': 'tag', 'order': 2},
            {'id': uuid.uuid4(), 'parent_id': None, 'label': 'Community', 'href': '/community', 'icon_key': 'users', 'order': 3},
            {'id': uuid.uuid4(), 'parent_id': None, 'label': 'Blog', 'href': '/blog', 'icon_key': 'newspaper', 'order': 4},
            {'id': uuid.uuid4(), 'parent_id': None, 'label': 'About', 'href': '/about', 'icon_key': 'info', 'order': 5},
            {'id': uuid.uuid4(), 'parent_id': None, 'label': 'Contact', 'href': '/contact', 'icon_key': 'mail', 'order': 6},
            {'id': uuid.uuid4(), 'parent_id': learn_id, 'label': 'Courses', 'href': '/courses', 'icon_key': 'layers', 'order': 0},
            {'id': uuid.uuid4(), 'parent_id': learn_id, 'label': 'Learning Path', 'href': '/learning-paths', 'icon_key': 'route', 'order': 1},
            {'id': uuid.uuid4(), 'parent_id': learn_id, 'label': 'Certification', 'href': '/certifications', 'icon_key': 'trophy', 'order': 2},
        ],
    )

    settings_id = uuid.uuid4()
    op.bulk_insert(
        footer_settings,
        [
            {
                'id': settings_id,
                'tagline': 'Live online training with real-world projects, industry experts, and career support.',
                'copyright_text': 'WebMagic Informatica. All rights reserved.',
            }
        ],
    )

    learn_col_id = uuid.uuid4()
    company_col_id = uuid.uuid4()
    account_col_id = uuid.uuid4()
    op.bulk_insert(
        footer_columns,
        [
            {'id': learn_col_id, 'settings_id': settings_id, 'title': 'Learn', 'order': 0},
            {'id': company_col_id, 'settings_id': settings_id, 'title': 'Company', 'order': 1},
            {'id': account_col_id, 'settings_id': settings_id, 'title': 'Account', 'order': 2},
        ],
    )
    op.bulk_insert(
        footer_links,
        [
            {'id': uuid.uuid4(), 'column_id': learn_col_id, 'label': 'Courses', 'href': '/courses', 'order': 0},
            {'id': uuid.uuid4(), 'column_id': learn_col_id, 'label': 'Classrooms', 'href': '/classrooms', 'order': 1},
            {'id': uuid.uuid4(), 'column_id': learn_col_id, 'label': 'Learning Paths', 'href': '/learning-paths', 'order': 2},
            {'id': uuid.uuid4(), 'column_id': learn_col_id, 'label': 'Certifications', 'href': '/certifications', 'order': 3},
            {'id': uuid.uuid4(), 'column_id': learn_col_id, 'label': 'Events', 'href': '/events', 'order': 4},
            {'id': uuid.uuid4(), 'column_id': company_col_id, 'label': 'About Us', 'href': '/about', 'order': 0},
            {'id': uuid.uuid4(), 'column_id': company_col_id, 'label': 'Community', 'href': '/community', 'order': 1},
            {'id': uuid.uuid4(), 'column_id': company_col_id, 'label': 'Blog', 'href': '/blog', 'order': 2},
            {'id': uuid.uuid4(), 'column_id': company_col_id, 'label': 'Contact', 'href': '/contact', 'order': 3},
            {'id': uuid.uuid4(), 'column_id': account_col_id, 'label': 'Log in', 'href': '/login', 'order': 0},
            {'id': uuid.uuid4(), 'column_id': account_col_id, 'label': 'My courses', 'href': '/student/my-courses', 'order': 1},
        ],
    )


def downgrade() -> None:
    op.drop_table('footer_links')
    op.drop_table('footer_columns')
    op.drop_table('footer_settings')
    op.drop_table('menu_items')
