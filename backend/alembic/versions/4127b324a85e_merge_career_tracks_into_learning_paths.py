"""merge career tracks into learning paths

Revision ID: 4127b324a85e
Revises: a3f7c1e9b4d6
Create Date: 2026-07-11 03:41:41.961449

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4127b324a85e'
down_revision: Union[str, Sequence[str], None] = 'a3f7c1e9b4d6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Fold career_tracks (and its course/tag/tool join tables) into
    learning_paths as a `kind` discriminator, preserving every row's id so
    the join-table rows can be re-pointed with a plain column rename in the
    INSERT ... SELECT below."""
    kind_enum = sa.Enum("TOPIC", "CAREER_TRACK", name="learning_path_kind")
    kind_enum.create(op.get_bind())
    op.add_column(
        "learning_paths",
        sa.Column(
            "kind", sa.Enum("TOPIC", "CAREER_TRACK", name="learning_path_kind"), nullable=False, server_default="TOPIC"
        ),
    )

    op.execute(
        """
        INSERT INTO learning_paths
            (id, title, slug, description, thumbnail_url, status, kind, category_id, created_at, updated_at)
        SELECT id, title, slug, description, thumbnail_url, status::text::learning_path_status,
               'CAREER_TRACK', category_id, created_at, updated_at
        FROM career_tracks
        """
    )
    op.execute(
        """
        INSERT INTO learning_path_courses (id, learning_path_id, course_id, "order")
        SELECT id, career_track_id, course_id, "order" FROM career_track_courses
        """
    )
    op.execute(
        """
        INSERT INTO learning_path_tags (learning_path_id, tag_id)
        SELECT career_track_id, tag_id FROM career_track_tags
        """
    )
    op.execute(
        """
        INSERT INTO learning_path_tools (learning_path_id, tool_id)
        SELECT career_track_id, tool_id FROM career_track_tools
        """
    )

    op.drop_table("career_track_tools")
    op.drop_table("career_track_tags")
    op.drop_table("career_track_courses")
    op.drop_index("ix_career_tracks_slug", table_name="career_tracks")
    op.drop_table("career_tracks")
    op.execute("DROP TYPE career_track_status")


def downgrade() -> None:
    """Split CAREER_TRACK-kind rows back out into their own tables."""
    op.execute("CREATE TYPE career_track_status AS ENUM ('DRAFT', 'PUBLISHED')")
    op.create_table(
        "career_tracks",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("slug", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("thumbnail_url", sa.String(length=1024), nullable=True),
        sa.Column("status", sa.Enum("DRAFT", "PUBLISHED", name="career_track_status"), nullable=False),
        sa.Column("category_id", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["category_id"], ["categories.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_career_tracks_slug", "career_tracks", ["slug"], unique=True)
    op.create_table(
        "career_track_courses",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("career_track_id", sa.Uuid(), nullable=False),
        sa.Column("course_id", sa.Uuid(), nullable=False),
        sa.Column("order", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["career_track_id"], ["career_tracks.id"]),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "career_track_tags",
        sa.Column("career_track_id", sa.Uuid(), nullable=False),
        sa.Column("tag_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["career_track_id"], ["career_tracks.id"]),
        sa.ForeignKeyConstraint(["tag_id"], ["tags.id"]),
        sa.PrimaryKeyConstraint("career_track_id", "tag_id"),
    )
    op.create_table(
        "career_track_tools",
        sa.Column("career_track_id", sa.Uuid(), nullable=False),
        sa.Column("tool_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["career_track_id"], ["career_tracks.id"]),
        sa.ForeignKeyConstraint(["tool_id"], ["tools.id"]),
        sa.PrimaryKeyConstraint("career_track_id", "tool_id"),
    )

    op.execute(
        """
        INSERT INTO career_tracks
            (id, title, slug, description, thumbnail_url, status, category_id, created_at, updated_at)
        SELECT id, title, slug, description, thumbnail_url, status::text::career_track_status,
               category_id, created_at, updated_at
        FROM learning_paths WHERE kind = 'CAREER_TRACK'
        """
    )
    op.execute(
        """
        INSERT INTO career_track_courses (id, career_track_id, course_id, "order")
        SELECT id, learning_path_id, course_id, "order" FROM learning_path_courses
        WHERE learning_path_id IN (SELECT id FROM learning_paths WHERE kind = 'CAREER_TRACK')
        """
    )
    op.execute(
        """
        INSERT INTO career_track_tags (career_track_id, tag_id)
        SELECT learning_path_id, tag_id FROM learning_path_tags
        WHERE learning_path_id IN (SELECT id FROM learning_paths WHERE kind = 'CAREER_TRACK')
        """
    )
    op.execute(
        """
        INSERT INTO career_track_tools (career_track_id, tool_id)
        SELECT learning_path_id, tool_id FROM learning_path_tools
        WHERE learning_path_id IN (SELECT id FROM learning_paths WHERE kind = 'CAREER_TRACK')
        """
    )
    op.execute(
        "DELETE FROM learning_path_tools WHERE learning_path_id IN (SELECT id FROM learning_paths WHERE kind = 'CAREER_TRACK')"
    )
    op.execute(
        "DELETE FROM learning_path_tags WHERE learning_path_id IN (SELECT id FROM learning_paths WHERE kind = 'CAREER_TRACK')"
    )
    op.execute(
        "DELETE FROM learning_path_courses WHERE learning_path_id IN (SELECT id FROM learning_paths WHERE kind = 'CAREER_TRACK')"
    )
    op.execute("DELETE FROM learning_paths WHERE kind = 'CAREER_TRACK'")
    op.drop_column("learning_paths", "kind")
    op.execute("DROP TYPE learning_path_kind")
