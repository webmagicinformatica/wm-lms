import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.taxonomy import Tag
    from app.models.user import User


class CommunityScope(str, enum.Enum):
    COURSE = "COURSE"
    CLASSROOM = "CLASSROOM"
    LESSON = "LESSON"
    GLOBAL = "GLOBAL"


class CommunityReportStatus(str, enum.Enum):
    PENDING = "PENDING"
    RESOLVED = "RESOLVED"
    DISMISSED = "DISMISSED"


class CommunityPost(Base):
    """A top-level discussion post or a reply to one, scoped to a Course,
    Classroom, Lesson (+ its course_id, since a Lesson can be attached to
    multiple courses -- see SectionLesson), or GLOBAL (no scope FK set at
    all). Exactly one of course_id/classroom_id/lesson_id combination is set
    per `scope`, enforced in schemas/community.py rather than a DB
    CheckConstraint (this codebase doesn't use those). Replies are flat --
    parent_id may only point at a top-level post (parent_id IS NULL),
    enforced at the route layer."""

    __tablename__ = "community_posts"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    scope: Mapped[CommunityScope] = mapped_column(Enum(CommunityScope, name="community_scope"))
    course_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("courses.id"), nullable=True)
    classroom_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("classrooms.id"), nullable=True)
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("lessons.id"), nullable=True)
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("community_posts.id"), nullable=True
    )
    author_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    # Only set (and required, see schemas/community.py) on top-level GLOBAL
    # posts -- replies and non-GLOBAL top-level posts (course/classroom/
    # lesson discussion, still untitled) leave this null.
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    body: Mapped[str] = mapped_column(Text)
    is_pinned: Mapped[bool] = mapped_column(Boolean, default=False)
    is_removed: Mapped[bool] = mapped_column(Boolean, default=False)
    removed_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    removed_by_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    removed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    author: Mapped["User"] = relationship(foreign_keys=[author_id])
    removed_by: Mapped["User | None"] = relationship(foreign_keys=[removed_by_id])
    tags: Mapped[list["Tag"]] = relationship(secondary="community_post_tags")


class CommunityUpvote(Base):
    """Existence of a row = this user upvoted this post -- same shape as
    LessonBookmark."""

    __tablename__ = "community_upvotes"
    __table_args__ = (UniqueConstraint("post_id", "user_id", name="uq_community_upvote_post_user"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    post_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("community_posts.id"))
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class CommunityReport(Base):
    """One report row per (post, reporter) ever -- resubmitting updates
    `reason` and resets `status` back to PENDING, same "resubmit updates it"
    idiom as LessonRating."""

    __tablename__ = "community_reports"
    __table_args__ = (
        UniqueConstraint("post_id", "reporter_id", name="uq_community_report_post_reporter"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    post_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("community_posts.id"))
    reporter_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(Text)
    status: Mapped[CommunityReportStatus] = mapped_column(
        Enum(CommunityReportStatus, name="community_report_status"), default=CommunityReportStatus.PENDING
    )
    resolved_by_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    post: Mapped["CommunityPost"] = relationship()
    reporter: Mapped["User"] = relationship(foreign_keys=[reporter_id])
    resolved_by: Mapped["User | None"] = relationship(foreign_keys=[resolved_by_id])
