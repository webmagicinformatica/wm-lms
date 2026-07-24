"""lab rich content

Drops Lab.type/file_url/external_url/sandbox_config -- those were the lab's
only "content" before, and duplicated what LabResource already covers (a lab
could already carry file/link resources via the Resources tab). Existing
file_url/external_url values are preserved as a LabResource row instead of
being dropped. `description` (already rich HTML for many existing labs,
authored via the course-editor's rich text field) becomes the lab's one
content field, same role as Lesson.body_content -- no new column needed.

Revision ID: a7c4f1e9b3d6
Revises: d2e5f9a3c7b1
Create Date: 2026-07-24 00:00:00.000000

"""
import uuid
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a7c4f1e9b3d6'
down_revision: Union[str, Sequence[str], None] = 'd2e5f9a3c7b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()

    # Preserve any existing file_url/external_url as a LabResource row before
    # dropping the columns -- same shape LabResource already stores.
    rows = bind.execute(
        sa.text(
            "SELECT id, title, type, file_url, external_url FROM labs "
            "WHERE file_url IS NOT NULL OR external_url IS NOT NULL"
        )
    ).fetchall()
    for row in rows:
        url = row.file_url or row.external_url
        resource_type = 'FILE' if row.file_url else 'EXTERNAL_LINK'
        bind.execute(
            sa.text(
                "INSERT INTO lab_resources (id, lab_id, title, type, url, \"order\") "
                "VALUES (:id, :lab_id, :title, :type, :url, 0)"
            ),
            {
                "id": uuid.uuid4(),
                "lab_id": row.id,
                "title": "Attachment",
                "type": resource_type,
                "url": url,
            },
        )

    op.drop_column('labs', 'file_url')
    op.drop_column('labs', 'external_url')
    op.drop_column('labs', 'sandbox_config')
    op.drop_column('labs', 'type')
    op.execute('DROP TYPE lab_type')


def downgrade() -> None:
    lab_type = sa.Enum('FILE', 'EXTERNAL_LINK', 'INTERACTIVE', name='lab_type')
    lab_type.create(op.get_bind())
    op.add_column('labs', sa.Column('type', lab_type, nullable=False, server_default='FILE'))
    op.add_column('labs', sa.Column('file_url', sa.String(length=1024), nullable=True))
    op.add_column('labs', sa.Column('external_url', sa.String(length=1024), nullable=True))
    op.add_column('labs', sa.Column('sandbox_config', sa.JSON(), nullable=True))
    op.alter_column('labs', 'type', server_default=None)
