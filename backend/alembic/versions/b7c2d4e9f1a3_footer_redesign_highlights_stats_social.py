"""add footer highlights/stats/legal_links/social_links/newsletter fields,
reseed footer content to match the redesigned layout

Revision ID: b7c2d4e9f1a3
Revises: a3f8e1c6b2d9
Create Date: 2026-07-14 00:00:00.000000

"""
import uuid
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b7c2d4e9f1a3'
down_revision: Union[str, Sequence[str], None] = 'a3f8e1c6b2d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    for column in ('highlights', 'stats', 'legal_links', 'social_links'):
        op.add_column('footer_settings', sa.Column(column, sa.JSON(), nullable=False, server_default='[]'))
        op.alter_column('footer_settings', column, server_default=None)
    for column in ('newsletter_title', 'newsletter_description'):
        op.add_column(
            'footer_settings', sa.Column(column, sa.String(length=500), nullable=False, server_default='')
        )
        op.alter_column('footer_settings', column, server_default=None)

    footer_settings = sa.table(
        'footer_settings',
        sa.column('id', sa.Uuid()),
        sa.column('tagline', sa.String()),
        sa.column('copyright_text', sa.String()),
        sa.column('highlights', sa.JSON()),
        sa.column('newsletter_title', sa.String()),
        sa.column('newsletter_description', sa.String()),
        sa.column('stats', sa.JSON()),
        sa.column('legal_links', sa.JSON()),
        sa.column('social_links', sa.JSON()),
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

    conn = op.get_bind()
    settings_id = conn.execute(sa.text('SELECT id FROM footer_settings LIMIT 1')).scalar()
    if settings_id is None:
        settings_id = uuid.uuid4()
        conn.execute(footer_settings.insert().values(id=settings_id, tagline='', copyright_text=''))

    conn.execute(
        footer_settings.update()
        .where(footer_settings.c.id == settings_id)
        .values(
            tagline='Empowering individuals and teams with practical cloud and DevOps skills through real-world training.',
            copyright_text='WebMagic Informatica. All rights reserved.',
            highlights=[
                {'icon_key': 'graduation-cap', 'label': 'Instructor-Led Training'},
                {'icon_key': 'code', 'label': 'Real Projects'},
                {'icon_key': 'users', 'label': 'Industry Expert Mentors'},
            ],
            newsletter_title='Newsletter',
            newsletter_description='Stay updated with the latest courses, tutorials and cloud insights.',
            stats=[
                {'icon_key': 'shield-check', 'label': 'Trusted by', 'value': '10K+ Learners'},
                {'icon_key': 'users', 'label': 'Sessions Conducted', 'value': '500+'},
                {'icon_key': 'star', 'label': 'Average Rating', 'value': '4.8 / 5'},
                {'icon_key': 'globe', 'label': 'Learners from', 'value': '50+ Countries'},
            ],
            legal_links=[
                {'label': 'Privacy Policy', 'href': '/privacy-policy'},
                {'label': 'Terms of Service', 'href': '/terms-of-service'},
                {'label': 'Refund Policy', 'href': '/refund-policy'},
            ],
            social_links=[
                {'platform': 'linkedin', 'url': '#'},
                {'platform': 'youtube', 'url': '#'},
                {'platform': 'x', 'url': '#'},
                {'platform': 'github', 'url': '#'},
            ],
        )
    )

    # Replace the old 3-column layout (Learn/Company/Account) with the
    # redesigned 4-column layout (Learn/Training/Resources/Company) --
    # Account (login/my courses) is dropped since it's not part of the new
    # design and those links already live in the header nav.
    old_column_ids = [row[0] for row in conn.execute(sa.text('SELECT id FROM footer_columns')).fetchall()]
    if old_column_ids:
        conn.execute(sa.text('DELETE FROM footer_links WHERE column_id = ANY(:ids)'), {'ids': old_column_ids})
        conn.execute(sa.text('DELETE FROM footer_columns WHERE id = ANY(:ids)'), {'ids': old_column_ids})

    learn_id, training_id, resources_id, company_id = (uuid.uuid4() for _ in range(4))
    conn.execute(
        footer_columns.insert(),
        [
            {'id': learn_id, 'settings_id': settings_id, 'title': 'Learn', 'order': 0},
            {'id': training_id, 'settings_id': settings_id, 'title': 'Training', 'order': 1},
            {'id': resources_id, 'settings_id': settings_id, 'title': 'Resources', 'order': 2},
            {'id': company_id, 'settings_id': settings_id, 'title': 'Company', 'order': 3},
        ],
    )
    conn.execute(
        footer_links.insert(),
        [
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'All Courses', 'href': '/courses', 'order': 0},
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'Cloud', 'href': '/courses', 'order': 1},
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'DevOps', 'href': '/courses', 'order': 2},
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'Kubernetes', 'href': '/courses', 'order': 3},
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'Security', 'href': '/courses', 'order': 4},
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'AI / ML', 'href': '/courses', 'order': 5},
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'Learning Paths', 'href': '/learning-paths', 'order': 6},
            {'id': uuid.uuid4(), 'column_id': learn_id, 'label': 'Certification Tracks', 'href': '/certifications', 'order': 7},
            {'id': uuid.uuid4(), 'column_id': training_id, 'label': 'Instructor-Led Training', 'href': '/training', 'order': 0},
            {'id': uuid.uuid4(), 'column_id': training_id, 'label': 'Live Sessions', 'href': '/live-sessions', 'order': 1},
            {'id': uuid.uuid4(), 'column_id': training_id, 'label': 'Corporate Training', 'href': '/corporate-training', 'order': 2},
            {'id': uuid.uuid4(), 'column_id': training_id, 'label': 'Workshops', 'href': '/workshops', 'order': 3},
            {'id': uuid.uuid4(), 'column_id': training_id, 'label': 'Bootcamps', 'href': '/bootcamps', 'order': 4},
            {'id': uuid.uuid4(), 'column_id': resources_id, 'label': 'Blog', 'href': '/blog', 'order': 0},
            {'id': uuid.uuid4(), 'column_id': resources_id, 'label': 'Tutorials', 'href': '/tutorials', 'order': 1},
            {'id': uuid.uuid4(), 'column_id': resources_id, 'label': 'Guides', 'href': '/guides', 'order': 2},
            {'id': uuid.uuid4(), 'column_id': resources_id, 'label': 'Cheat Sheets', 'href': '/cheat-sheets', 'order': 3},
            {'id': uuid.uuid4(), 'column_id': resources_id, 'label': 'Ebooks', 'href': '/ebooks', 'order': 4},
            {'id': uuid.uuid4(), 'column_id': resources_id, 'label': 'Tools & Templates', 'href': '/tools-templates', 'order': 5},
            {'id': uuid.uuid4(), 'column_id': resources_id, 'label': 'FAQ', 'href': '/faq', 'order': 6},
            {'id': uuid.uuid4(), 'column_id': company_id, 'label': 'About Us', 'href': '/about', 'order': 0},
            {'id': uuid.uuid4(), 'column_id': company_id, 'label': 'Our Instructors', 'href': '/instructors', 'order': 1},
            {'id': uuid.uuid4(), 'column_id': company_id, 'label': 'Careers', 'href': '/jobs', 'order': 2},
            {'id': uuid.uuid4(), 'column_id': company_id, 'label': 'Testimonials', 'href': '/testimonials', 'order': 3},
            {'id': uuid.uuid4(), 'column_id': company_id, 'label': 'Partner With Us', 'href': '/partner', 'order': 4},
            {'id': uuid.uuid4(), 'column_id': company_id, 'label': 'Contact Us', 'href': '/contact', 'order': 5},
        ],
    )


def downgrade() -> None:
    for column in ('newsletter_title', 'newsletter_description', 'social_links', 'legal_links', 'stats', 'highlights'):
        op.drop_column('footer_settings', column)
