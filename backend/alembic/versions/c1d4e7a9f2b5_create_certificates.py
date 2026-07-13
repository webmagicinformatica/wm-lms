"""create certificates

Revision ID: c1d4e7a9f2b5
Revises: d8f3a6c2b9e5, e7b3d9f1a4c8
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c1d4e7a9f2b5'
down_revision: Union[str, Sequence[str], None] = ('d8f3a6c2b9e5', 'e7b3d9f1a4c8')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('certificates',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('user_id', sa.Uuid(), nullable=False),
    sa.Column('course_id', sa.Uuid(), nullable=True),
    sa.Column('classroom_id', sa.Uuid(), nullable=True),
    sa.Column('certificate_number', sa.String(length=32), nullable=False),
    sa.Column('recipient_name', sa.String(length=255), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('status', sa.Enum('ISSUED', 'REVOKED', name='certificate_status'), nullable=False),
    sa.Column('pdf_url', sa.String(length=1024), nullable=True),
    sa.Column('issued_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['classroom_id'], ['classrooms.id'], ),
    sa.ForeignKeyConstraint(['course_id'], ['courses.id'], ),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_certificates_certificate_number'), 'certificates', ['certificate_number'], unique=True)
    op.create_index(
        'uq_certificate_user_course', 'certificates', ['user_id', 'course_id'],
        unique=True, postgresql_where=sa.text('course_id IS NOT NULL'),
    )
    op.create_index(
        'uq_certificate_user_classroom', 'certificates', ['user_id', 'classroom_id'],
        unique=True, postgresql_where=sa.text('classroom_id IS NOT NULL'),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('uq_certificate_user_classroom', table_name='certificates')
    op.drop_index('uq_certificate_user_course', table_name='certificates')
    op.drop_index(op.f('ix_certificates_certificate_number'), table_name='certificates')
    op.drop_table('certificates')
    op.execute('DROP TYPE certificate_status')
