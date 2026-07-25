"""add video to labs

Lab can now also carry an optional YouTube/Vimeo/S3 video walkthrough,
same as Lesson -- independent of description (a lab can have a video, the
written instructions, both, or neither).

Revision ID: b3e6d1c9a4f7
Revises: a7c4f1e9b3d6
Create Date: 2026-07-25 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b3e6d1c9a4f7'
down_revision: Union[str, Sequence[str], None] = 'a7c4f1e9b3d6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    lab_video_provider = sa.Enum('YOUTUBE', 'VIMEO', 'S3', name='lab_video_provider')
    lab_video_provider.create(op.get_bind())
    op.add_column('labs', sa.Column('video_url', sa.String(length=1024), nullable=True))
    op.add_column('labs', sa.Column('video_provider', lab_video_provider, nullable=True))


def downgrade() -> None:
    op.drop_column('labs', 'video_provider')
    op.drop_column('labs', 'video_url')
    op.execute('DROP TYPE lab_video_provider')
