from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.blog import BlogPost, BlogPostStatus
from app.schemas.taxonomy import CategoryRead, TagRead
from app.services.youtube import YoutubeUrl


class BlogPostCreate(BaseModel):
    title: str
    slug: str | None = None
    excerpt: str | None = None
    content: str | None = None
    thumbnail_url: str | None = None
    youtube_url: YoutubeUrl = None
    category_id: UUID | None = None
    tag_names: list[str] = []


class BlogPostUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    excerpt: str | None = None
    content: str | None = None
    thumbnail_url: str | None = None
    youtube_url: YoutubeUrl = None
    status: BlogPostStatus | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None


class BlogPostRead(BaseModel):
    id: UUID
    title: str
    slug: str
    excerpt: str | None
    content: str | None
    thumbnail_url: str | None
    youtube_url: str | None = None
    status: BlogPostStatus
    category: CategoryRead | None
    tags: list[TagRead]
    author_id: UUID
    author_name: str
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_post(cls, post: BlogPost) -> "BlogPostRead":
        return cls(
            id=post.id,
            title=post.title,
            slug=post.slug,
            excerpt=post.excerpt,
            content=post.content,
            thumbnail_url=post.thumbnail_url,
            youtube_url=post.youtube_url,
            status=post.status,
            category=CategoryRead.model_validate(post.category) if post.category else None,
            tags=[TagRead.model_validate(tag) for tag in post.tags],
            author_id=post.author_id,
            author_name=post.author.name,
            created_at=post.created_at,
            updated_at=post.updated_at,
        )


# --- Public catalog (unauthenticated-safe) ---


class BlogPostCatalogItem(BaseModel):
    id: UUID
    title: str
    slug: str
    excerpt: str | None
    content: str | None
    thumbnail_url: str | None
    youtube_url: str | None = None
    category: CategoryRead | None
    tags: list[TagRead]
    author_name: str
    created_at: datetime
    # Whether the current caller has saved this post -- always False for
    # anonymous visitors, computed per-request for logged-in ones (see
    # routes/blog.py's use of get_current_user_optional).
    is_saved: bool = False

    @classmethod
    def from_post(cls, post: BlogPost, *, is_saved: bool = False) -> "BlogPostCatalogItem":
        return cls(
            id=post.id,
            title=post.title,
            slug=post.slug,
            excerpt=post.excerpt,
            content=post.content,
            thumbnail_url=post.thumbnail_url,
            youtube_url=post.youtube_url,
            category=CategoryRead.model_validate(post.category) if post.category else None,
            tags=[TagRead.model_validate(tag) for tag in post.tags],
            author_name=post.author.name,
            created_at=post.created_at,
            is_saved=is_saved,
        )
