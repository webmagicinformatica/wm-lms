from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class BlogBookmarkUpdate(BaseModel):
    bookmarked: bool


class BlogBookmarkRead(BaseModel):
    bookmarked: bool


class SavedBlogPostRead(BaseModel):
    """One row in the current user's saved-posts list -- enough to render
    and link back to the post without a second fetch."""

    blog_post_id: UUID
    title: str
    slug: str
    thumbnail_url: str | None
    author_name: str
    saved_at: datetime
