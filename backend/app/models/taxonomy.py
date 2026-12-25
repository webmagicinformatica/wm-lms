import enum
import uuid

from sqlalchemy import Column, Enum, ForeignKey, String, Table, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id"), nullable=True
    )

    parent: Mapped["Category | None"] = relationship(remote_side=[id])


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True)


class ToolKind(str, enum.Enum):
    TOOL = "TOOL"
    CERT = "CERT"
    HIRING_PARTNER = "HIRING_PARTNER"
    FINANCING_PARTNER = "FINANCING_PARTNER"


class Tool(Base):
    """A named software tool, external certification, or employer/partner
    logo attached to a piece of content, carrying an icon so it can be
    rendered as a badge on cards and detail pages. TOOL/CERT rows are
    free-typed, resolve-or-create (see get_or_create_tools) with an
    auto-matched Simple Icons lookup; HIRING_PARTNER/FINANCING_PARTNER rows
    are admin-managed via explicit CRUD + hand-uploaded logo (no auto-match
    for arbitrary employer names) and only ever attached to a Classroom.
    `slug` is only unique per kind so "AWS" can exist once as a tool and once
    as a cert without colliding."""

    __tablename__ = "tools"
    __table_args__ = (UniqueConstraint("slug", "kind", name="uq_tool_slug_kind"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(150))
    slug: Mapped[str] = mapped_column(String(150), index=True)
    kind: Mapped[ToolKind] = mapped_column(Enum(ToolKind, name="tool_kind"))
    # Best-effort auto-matched (see app/services/icon_lookup.py) or filled in
    # manually by an admin via the Tools admin page. Null until resolved.
    icon_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    # UI-02: how the logo reads on the site's light and dark cards ("dark",
    # "light" or "ok"), measured by app/services/icon_tone.py for the URL in
    # icon_tone_url. A tone measured for another URL is stale and not served.
    icon_tone: Mapped[str | None] = mapped_column(String(10), nullable=True)
    icon_tone_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)

    @property
    def current_icon_tone(self) -> str | None:
        """The stored tone, only while it was measured for today's icon_url."""
        if self.icon_url and self.icon_tone_url == self.icon_url:
            return self.icon_tone
        return None

    # CERT only, optional: shown on learning path certification cards.
    exam_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    level: Mapped[str | None] = mapped_column(String(50), nullable=True)


# Plain association tables (no extra columns needed) -- one per content type,
# mirroring the codebase's convention of explicit per-relationship tables
# rather than a polymorphic tags-on-anything table.
course_tags = Table(
    "course_tags",
    Base.metadata,
    Column("course_id", ForeignKey("courses.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

event_tags = Table(
    "event_tags",
    Base.metadata,
    Column("event_id", ForeignKey("events.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

learning_path_tags = Table(
    "learning_path_tags",
    Base.metadata,
    Column("learning_path_id", ForeignKey("learning_paths.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

certification_tags = Table(
    "certification_tags",
    Base.metadata,
    Column("certification_id", ForeignKey("certifications.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

classroom_tags = Table(
    "classroom_tags",
    Base.metadata,
    Column("classroom_id", ForeignKey("classrooms.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

community_post_tags = Table(
    "community_post_tags",
    Base.metadata,
    Column("community_post_id", ForeignKey("community_posts.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

job_tags = Table(
    "job_tags",
    Base.metadata,
    Column("job_id", ForeignKey("job_opportunities.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

student_profile_skills = Table(
    "student_profile_skills",
    Base.metadata,
    Column("student_profile_id", ForeignKey("student_profiles.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)

blog_post_tags = Table(
    "blog_post_tags",
    Base.metadata,
    Column("blog_post_id", ForeignKey("blog_posts.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)


# One join table per content type holding both TOOL and CERT kind rows (see
# Tool.kind above) -- callers split them back out by kind when building read
# schemas, same as course_tags etc. above but for icon-bearing tools/certs.
course_tools = Table(
    "course_tools",
    Base.metadata,
    Column("course_id", ForeignKey("courses.id"), primary_key=True),
    Column("tool_id", ForeignKey("tools.id"), primary_key=True),
)

event_tools = Table(
    "event_tools",
    Base.metadata,
    Column("event_id", ForeignKey("events.id"), primary_key=True),
    Column("tool_id", ForeignKey("tools.id"), primary_key=True),
)

learning_path_tools = Table(
    "learning_path_tools",
    Base.metadata,
    Column("learning_path_id", ForeignKey("learning_paths.id"), primary_key=True),
    Column("tool_id", ForeignKey("tools.id"), primary_key=True),
)

certification_tools = Table(
    "certification_tools",
    Base.metadata,
    Column("certification_id", ForeignKey("certifications.id"), primary_key=True),
    Column("tool_id", ForeignKey("tools.id"), primary_key=True),
)

classroom_tools = Table(
    "classroom_tools",
    Base.metadata,
    Column("classroom_id", ForeignKey("classrooms.id"), primary_key=True),
    Column("tool_id", ForeignKey("tools.id"), primary_key=True),
)
