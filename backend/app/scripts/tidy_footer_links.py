"""Removes footer links that lead nowhere useful, so visitors (and AdSense
reviewers, who reject sites with broken or "under construction"
navigation) never land on an empty or login-only page:

- course filters (/courses?category_id=… or ?q=…) that match no published course
- pages that only signed-in users can open (/jobs, /instructors)

Prints every removed link first (label and href), so the log doubles as a
backup: add any back from Admin > Homepage & Menu > Footer. Columns left
empty are removed too. Safe to re-run.

Usage: docker compose exec backend python -m app.scripts.tidy_footer_links
"""

import asyncio
from urllib.parse import parse_qs, urlparse
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus
from app.models.site_content import FooterColumn, FooterSettings

LOGIN_ONLY = {"/jobs", "/instructors"}


async def dead_reason(db, href: str) -> str | None:
    url = urlparse(href)
    if url.netloc:
        return None
    if url.path.rstrip("/") in LOGIN_ONLY:
        return "only signed-in users can open it"
    if url.path.rstrip("/") == "/courses" and url.query:
        q = parse_qs(url.query)
        published = select(func.count(Course.id)).where(Course.status == CourseStatus.PUBLISHED)
        if "category_id" in q:
            try:
                cat = UUID(q["category_id"][0])
            except ValueError:
                return "invalid category"
            if not await db.scalar(published.where(Course.category_id == cat)):
                return "no published courses in this category"
        elif "q" in q:
            term = q["q"][0]
            if not await db.scalar(published.where(Course.title.ilike(f"%{term}%"))):
                return f"no published course matches '{term}'"
    return None


async def main() -> None:
    async with AsyncSessionLocal() as db:
        settings = await db.scalar(
            select(FooterSettings).options(selectinload(FooterSettings.columns).selectinload(FooterColumn.links)).limit(1)
        )
        if settings is None:
            print("no footer settings; nothing to do")
            return
        removed = 0
        for col in list(settings.columns):
            for link in list(col.links):
                reason = await dead_reason(db, link.href)
                if reason:
                    print(f"REMOVED [{col.title}] {link.label} -> {link.href}  ({reason})")
                    col.links.remove(link)
                    await db.delete(link)
                    removed += 1
            if not col.links:
                print(f"REMOVED empty column [{col.title}]")
                settings.columns.remove(col)
                await db.delete(col)
        await db.commit()
        print(f"done: {removed} link(s) removed")
        for col in settings.columns:
            print(f"KEPT [{col.title}]: " + ", ".join(f"{l.label} -> {l.href}" for l in col.links))


if __name__ == "__main__":
    asyncio.run(main())
