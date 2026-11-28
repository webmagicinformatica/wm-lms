"""Publishes the AI blog series from app/scripts/data/ai_blog_posts.json.

Each post goes into the "Agentic AI" blog category (created if missing),
with its tags, as PUBLISHED. Posts whose slug already exists are left
untouched, so this is safe to re-run. Publish dates are spread one day
apart, ending today, so the blog doesn't show twelve posts with the same
timestamp. Cover images are set separately by the "Apply course images"
workflow from ops/blog-images/<slug>.jpg.

Usage: docker compose exec backend python -m app.scripts.create_ai_blog_posts
"""

import asyncio
import json
import pathlib
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.blog import BlogPost, BlogPostStatus
from app.models.course import Course
from app.models.taxonomy import Category
from app.models.user import Role, User
from app.services.taxonomy import get_or_create_tags

DATA = pathlib.Path(__file__).parent / "data" / "ai_blog_posts.json"
CATEGORY_SLUG = "agentic-ai"
CATEGORY_NAME = "Agentic AI"


async def pick_author(db) -> User:
    course = await db.scalar(select(Course).where(Course.slug == "ai-for-beginners"))
    if course is not None:
        author = await db.get(User, course.instructor_id)
        if author is not None:
            return author
    author = await db.scalar(select(User).where(User.role == Role.ADMIN).order_by(User.created_at))
    if author is None:
        raise SystemExit("No admin user to use as the author")
    return author


async def main() -> None:
    posts = json.loads(DATA.read_text())
    async with AsyncSessionLocal() as db:
        category = await db.scalar(select(Category).where(Category.slug == CATEGORY_SLUG))
        if category is None:
            category = Category(name=CATEGORY_NAME, slug=CATEGORY_SLUG)
            db.add(category)
            await db.flush()
            print(f"Created category {CATEGORY_NAME}")
        author = await pick_author(db)
        print(f"Author: {author.email}")

        now = datetime.now(timezone.utc)
        created = 0
        for i, post in enumerate(posts):
            if await db.scalar(select(BlogPost.id).where(BlogPost.slug == post["slug"])):
                print(f"EXISTS {post['slug']}")
                continue
            # First post in the file is the oldest; the last one is today.
            when = now - timedelta(days=len(posts) - 1 - i)
            db.add(
                BlogPost(
                    title=post["title"],
                    slug=post["slug"],
                    excerpt=post["excerpt"],
                    content=post["content"],
                    status=BlogPostStatus.PUBLISHED,
                    category_id=category.id,
                    author_id=author.id,
                    tags=await get_or_create_tags(db, post["tags"]),
                    created_at=when,
                    updated_at=when,
                )
            )
            created += 1
            print(f"ADDED  {post['slug']}")
        await db.commit()
        print(f"Done: {created} added, {len(posts) - created} already there")


if __name__ == "__main__":
    asyncio.run(main())
