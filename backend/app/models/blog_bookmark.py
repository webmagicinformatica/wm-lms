import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.blog import BlogPost
    from app.models.user import User


class BlogPostBookmark(Base):
    """Marks a BlogPost as saved by a user for later. Existence of a row
    means saved; un-marking deletes the row -- same one-row-per-(user, post)
    shape as LessonBookmark."""

    __tablename__ = "blog_post_bookmarks"
    __table_args__ = (UniqueConstraint("user_id", "blog_post_id", name="uq_blog_bookmark_user_post"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    blog_post_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("blog_posts.id"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship()
    blog_post: Mapped["BlogPost"] = relationship()
