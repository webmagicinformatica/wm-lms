"""Publishes the search articles (SEO-28) from app/scripts/data/seo_blog_posts.json.

Each post has a publish_on date (YYYY-MM-DD, India time). A run publishes the
posts whose date has come and that aren't on the site yet: into their category
(matched by slug, created if missing), with their tags, as PUBLISHED, by the
first admin, dated now. The "Publish the day's article" workflow runs it every
morning at 9:00 IST, so queued articles go out one a day; a missed morning
catches up the next. A post whose slug already exists is left untouched (so a
post deleted in admin comes back: remove it from the data file too); with
--update its title, excerpt, content, category and tags are replaced (publish
date kept), to ship a correction. Without --apply nothing is saved (a dry run).

Usage: docker compose exec backend python -m app.scripts.create_seo_blog_posts [--update] [--apply]
"""

import asyncio
import json
import pathlib
import re
import sys
from datetime import date, datetime, timedelta, timezone

DATA = pathlib.Path(__file__).parent / "data" / "seo_blog_posts.json"
SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
FIELDS = ("title", "slug", "excerpt", "category", "tags", "content", "publish_on")
IST = timezone(timedelta(hours=5, minutes=30))


def today_ist() -> date:
    return datetime.now(IST).date()


def category_slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def validate(posts: object) -> list[str]:
    """Problems with the data file; empty when it is fine (also run by PR checks)."""
    if not isinstance(posts, list) or not posts:
        return ["the file must be a non-empty list of posts"]
    problems: list[str] = []
    seen: set[str] = set()
    for i, post in enumerate(posts):
        where = f"post {i + 1}"
        if not isinstance(post, dict):
            problems.append(f"{where}: not an object")
            continue
        missing = [f for f in FIELDS if not post.get(f)]
        if missing:
            problems.append(f"{where}: missing {', '.join(missing)}")
            continue
        where = post["slug"]
        if not SLUG.match(post["slug"]):
            problems.append(f"{where}: slug must be lowercase words joined by hyphens")
        if post["slug"] in seen:
            problems.append(f"{where}: slug used twice")
        seen.add(post["slug"])
        if len(post["title"]) > 60:
            problems.append(f"{where}: title is {len(post['title'])} characters (max 60)")
        if not 120 <= len(post["excerpt"]) <= 160:
            problems.append(f"{where}: excerpt is {len(post['excerpt'])} characters (120-160)")
        if not isinstance(post["tags"], list) or not all(isinstance(t, str) and t for t in post["tags"]):
            problems.append(f"{where}: tags must be a list of words")
        try:
            date.fromisoformat(post["publish_on"])
        except (TypeError, ValueError):
            problems.append(f"{where}: publish_on must be a date like 2027-01-05")
        body = post["content"]
        if re.search(r"<\s*(script|style|iframe|h1)\b|\son\w+\s*=|javascript:", body, re.I):
            problems.append(f"{where}: content has a script, style, iframe, h1 or event attribute")
    return problems


def load() -> list[dict]:
    posts = json.loads(DATA.read_text())
    problems = validate(posts)
    if problems:
        raise SystemExit("seo_blog_posts.json:\n  " + "\n  ".join(problems))
    return posts


async def main(update: bool, apply: bool) -> None:
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    from app.database import AsyncSessionLocal
    from app.models.blog import BlogPost, BlogPostStatus
    from app.models.taxonomy import Category
    from app.models.user import Role, User
    from app.services.taxonomy import get_or_create_tags

    today = today_ist()
    posts = load()
    waiting = [p["slug"] for p in posts if date.fromisoformat(p["publish_on"]) > today]
    async with AsyncSessionLocal() as db:
        author = await db.scalar(select(User).where(User.role == Role.ADMIN).order_by(User.created_at))
        if author is None:
            raise SystemExit("No admin user to use as the author")
        categories: dict[str, Category] = {}

        async def category(name: str) -> Category:
            # Looked up (or created) only when a due post needs it.
            if name not in categories:
                slug = category_slug(name)
                cat = await db.scalar(select(Category).where(Category.slug == slug))
                if cat is None:
                    cat = Category(name=name, slug=slug)
                    db.add(cat)
                    await db.flush()
                    print(f"NEW CATEGORY {name}")
                categories[name] = cat
            return categories[name]

        now = datetime.now(timezone.utc)
        added = updated = 0
        for post in posts:
            existing = await db.scalar(
                select(BlogPost).where(BlogPost.slug == post["slug"]).options(selectinload(BlogPost.tags))
            )
            if existing is None and post["slug"] in waiting:
                continue
            if existing is not None and not update:
                print(f"EXISTS  {post['slug']}")
                continue
            tags = await get_or_create_tags(db, post["tags"])
            if existing is not None:
                existing.title, existing.excerpt, existing.content = post["title"], post["excerpt"], post["content"]
                existing.category_id, existing.tags = (await category(post["category"])).id, tags
                updated += 1
                print(f"UPDATE  {post['slug']}")
                continue
            db.add(
                BlogPost(
                    title=post["title"],
                    slug=post["slug"],
                    excerpt=post["excerpt"],
                    content=post["content"],
                    status=BlogPostStatus.PUBLISHED,
                    category_id=(await category(post["category"])).id,
                    author_id=author.id,
                    tags=tags,
                    created_at=now,
                    updated_at=now,
                )
            )
            added += 1
            print(f"ADD     {post['slug']}")
        if waiting:
            print(f"Waiting for their date: {len(waiting)} (next {min(p['publish_on'] for p in posts if p['slug'] in waiting)})")
        if apply:
            await db.commit()
            print(f"Saved: {added} added, {updated} updated")
        else:
            await db.rollback()
            print(f"Dry run: {added} to add, {updated} to update. Add --apply to save.")


if __name__ == "__main__":
    asyncio.run(main(update="--update" in sys.argv, apply="--apply" in sys.argv))
