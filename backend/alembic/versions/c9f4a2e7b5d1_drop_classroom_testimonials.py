"""drop classroom_testimonials

Revision ID: c9f4a2e7b5d1
Revises: b6d2f8a1c3e9
Create Date: 2026-07-16 11:00:00.000000

Classroom testimonials were per-classroom and admin-curated; replaced by the
site-wide Google Reviews carousel (see app.models.google_review), which now
covers the classroom detail page too. The 3 rows that existed here were
migrated into google_reviews as source="manual" entries before this ran.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c9f4a2e7b5d1'
down_revision: Union[str, Sequence[str], None] = 'b6d2f8a1c3e9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_table('classroom_testimonials')


def downgrade() -> None:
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
