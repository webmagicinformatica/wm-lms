import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user, get_current_user_optional, require_role
from app.core.slugify import slugify
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.blog import BlogPost, BlogPostStatus
from app.models.blog_bookmark import BlogPostBookmark
from app.models.taxonomy import Category
from app.models.user import Role, User
from app.schemas.blog import BlogPostCatalogItem, BlogPostCreate, BlogPostRead, BlogPostUpdate
from app.schemas.blog_bookmark import BlogBookmarkRead, BlogBookmarkUpdate, SavedBlogPostRead
from app.services.taxonomy import get_or_create_tags

router = APIRouter(prefix="/api", tags=["blog"])

DETAIL_OPTIONS = (
    selectinload(BlogPost.category),
    selectinload(BlogPost.tags),
    selectinload(BlogPost.author),
)


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "post"
    slug = base
    while await db.scalar(select(BlogPost).where(BlogPost.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_or_404(db: AsyncSession, post_id: UUID) -> BlogPost:
    post = await db.get(BlogPost, post_id, options=DETAIL_OPTIONS)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Blog post not found")
    return post


# --- Admin curation ---


@router.post("/admin/blog", response_model=BlogPostRead, status_code=status.HTTP_201_CREATED)
async def create_blog_post(
    payload: BlogPostCreate,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> BlogPostRead:
    slug = payload.slug or await _unique_slug(db, payload.title)
    tags = await get_or_create_tags(db, payload.tag_names)
    post = BlogPost(
        title=payload.title,
        slug=slug,
        excerpt=payload.excerpt,
        content=payload.content,
        thumbnail_url=payload.thumbnail_url,
        youtube_url=payload.youtube_url,
        category_id=payload.category_id,
        author_id=admin.id,
        tags=tags,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post, attribute_names=["category", "tags", "author"])
    return BlogPostRead.from_post(post)


@router.get("/admin/blog", response_model=Page[BlogPostRead])
async def list_blog_posts_admin(
    page_params: PageParams = Depends(),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[BlogPostRead]:
    query = select(BlogPost).order_by(BlogPost.created_at.desc(), BlogPost.id).options(*DETAIL_OPTIONS)
    posts, total = await paginate_scalars(db, query, page_params)
    return Page[BlogPostRead](
        items=[BlogPostRead.from_post(post) for post in posts],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.get("/admin/blog/{post_id}", response_model=BlogPostRead)
async def get_blog_post_admin(
    post_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> BlogPostRead:
    post = await _get_or_404(db, post_id)
    return BlogPostRead.from_post(post)


@router.patch("/admin/blog/{post_id}", response_model=BlogPostRead)
async def update_blog_post(
    post_id: UUID,
    payload: BlogPostUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> BlogPostRead:
    post = await _get_or_404(db, post_id)
    updates = payload.model_dump(exclude_unset=True)
    tag_names = updates.pop("tag_names", None)
    for field, value in updates.items():
        setattr(post, field, value)
    if tag_names is not None:
        post.tags = await get_or_create_tags(db, tag_names)
    await db.commit()
    await db.refresh(post, attribute_names=["category", "tags", "author"])
    return BlogPostRead.from_post(post)


@router.delete("/admin/blog/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_blog_post(
    post_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    post = await _get_or_404(db, post_id)
    await db.delete(post)
    await db.commit()


async def _saved_post_ids(db: AsyncSession, user: User | None) -> set[UUID]:
    if user is None:
        return set()
    rows = await db.scalars(
        select(BlogPostBookmark.blog_post_id).where(BlogPostBookmark.user_id == user.id)
    )
    return set(rows)


# --- Public catalog ---


@router.get("/catalog/blog", response_model=list[BlogPostCatalogItem])
async def list_blog_posts_catalog(
    category: str | None = Query(default=None, description="Filter by category slug"),
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> list[BlogPostCatalogItem]:
    query = (
        select(BlogPost)
        .where(BlogPost.status == BlogPostStatus.PUBLISHED)
        .order_by(BlogPost.created_at.desc())
        .options(*DETAIL_OPTIONS)
    )
    if category:
        query = query.join(Category, BlogPost.category_id == Category.id).where(Category.slug == category)
    posts = list(await db.scalars(query))
    saved_ids = await _saved_post_ids(db, user)
    return [BlogPostCatalogItem.from_post(post, is_saved=post.id in saved_ids) for post in posts]


@router.get("/catalog/blog/{slug}", response_model=BlogPostCatalogItem)
async def get_blog_post_catalog(
    slug: str,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> BlogPostCatalogItem:
    post = await db.scalar(
        select(BlogPost)
        .where(BlogPost.slug == slug, BlogPost.status == BlogPostStatus.PUBLISHED)
        .options(*DETAIL_OPTIONS)
    )
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Blog post not found")
    saved_ids = await _saved_post_ids(db, user)
    return BlogPostCatalogItem.from_post(post, is_saved=post.id in saved_ids)


@router.get("/catalog/blog/{slug}/related", response_model=list[BlogPostCatalogItem])
async def get_related_blog_posts(
    slug: str,
    limit: int = Query(default=3, le=10),
    db: AsyncSession = Depends(get_db),
) -> list[BlogPostCatalogItem]:
    """Same category first (most recent), then backfilled with the most
    recent other published posts -- simple and fast rather than a real
    similarity search, which this content volume doesn't warrant yet."""
    post = await db.scalar(
        select(BlogPost).where(BlogPost.slug == slug, BlogPost.status == BlogPostStatus.PUBLISHED)
    )
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Blog post not found")

    base_query = (
        select(BlogPost)
        .where(BlogPost.status == BlogPostStatus.PUBLISHED, BlogPost.id != post.id)
        .options(*DETAIL_OPTIONS)
    )

    results: list[BlogPost] = []
    if post.category_id is not None:
        same_category = await db.scalars(
            base_query.where(BlogPost.category_id == post.category_id)
            .order_by(BlogPost.created_at.desc())
            .limit(limit)
        )
        results.extend(same_category)

    if len(results) < limit:
        seen_ids = {p.id for p in results}
        remaining = limit - len(results)
        others = await db.scalars(
            base_query.order_by(BlogPost.created_at.desc()).limit(limit + len(seen_ids))
        )
        for candidate in others:
            if candidate.id in seen_ids:
                continue
            results.append(candidate)
            seen_ids.add(candidate.id)
            if len(results) >= limit:
                break

    return [BlogPostCatalogItem.from_post(p) for p in results[:limit]]


# --- Saved posts (any authenticated user) ---


@router.put("/blog/{slug}/save", response_model=BlogBookmarkRead)
async def set_blog_bookmark(
    slug: str,
    payload: BlogBookmarkUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BlogBookmarkRead:
    post = await db.scalar(
        select(BlogPost).where(BlogPost.slug == slug, BlogPost.status == BlogPostStatus.PUBLISHED)
    )
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Blog post not found")

    existing = await db.scalar(
        select(BlogPostBookmark).where(
            BlogPostBookmark.blog_post_id == post.id, BlogPostBookmark.user_id == user.id
        )
    )
    if payload.bookmarked:
        if existing is None:
            db.add(BlogPostBookmark(user_id=user.id, blog_post_id=post.id))
    elif existing is not None:
        await db.delete(existing)

    await db.commit()
    return BlogBookmarkRead(bookmarked=payload.bookmarked)


@router.get("/blog/saved", response_model=list[SavedBlogPostRead])
async def list_my_saved_posts(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[SavedBlogPostRead]:
    bookmarks = list(
        await db.scalars(
            select(BlogPostBookmark)
            .where(BlogPostBookmark.user_id == user.id)
            .options(selectinload(BlogPostBookmark.blog_post).selectinload(BlogPost.author))
            .order_by(BlogPostBookmark.created_at.desc())
        )
    )
    return [
        SavedBlogPostRead(
            blog_post_id=b.blog_post_id,
            title=b.blog_post.title,
            slug=b.blog_post.slug,
            thumbnail_url=b.blog_post.thumbnail_url,
            author_name=b.blog_post.author.name,
            saved_at=b.created_at,
        )
        for b in bookmarks
    ]
