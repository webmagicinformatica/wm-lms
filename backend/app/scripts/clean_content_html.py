"""Cleans the HTML already stored in lesson bodies, lab instructions and course descriptions (P10-01).

New writes are cleaned by the model validators; this brings older rows to the same allowlist
(app/core/rich_text.py: clean_content_html; course descriptions use clean_rich_html, no pictures or embeds). Removes scripts, event handlers, iframes, styles other
than colour and alignment, and unsafe links. Normal formatting is kept.

Dry run by default: prints each row that would change and what the cleaning removes. Pass --apply to save.
Usage: python -m app.scripts.clean_content_html [--apply]
"""

import asyncio
import difflib
import sys

from sqlalchemy import select

from app.core.rich_text import clean_content_html, clean_rich_html
from app.database import AsyncSessionLocal
from app.models.course import Course, Lesson
from app.models.lab import Lab

FIELDS = [(Lesson, "body_content", clean_content_html), (Lab, "description", clean_content_html), (Course, "description", clean_rich_html)]


def _removed(before: str, after: str, limit: int = 160) -> str:
    """A short view of what cleaning dropped, for the dry-run log."""
    gone = [
        before[a1:a2]
        for op, a1, a2, _b1, _b2 in difflib.SequenceMatcher(None, before, after, autojunk=False).get_opcodes()
        if op in ("delete", "replace")
    ]
    text = " … ".join(g.strip() for g in gone if g.strip())
    return text[:limit] + ("…" if len(text) > limit else "")


async def main() -> None:
    apply = "--apply" in sys.argv
    changed = 0
    async with AsyncSessionLocal() as db:
        for model, field, clean in FIELDS:
            column = getattr(model, field)
            rows = (await db.scalars(select(model).where(column.is_not(None)))).all()
            for row in rows:
                value = getattr(row, field)
                cleaned = clean(value)
                if cleaned == value:
                    continue
                changed += 1
                label = getattr(row, "title", "")
                print(f"{'CLEAN' if apply else 'WOULD CLEAN'} {model.__tablename__}.{field} id={row.id} {label!r}")
                print(f"    removed: {_removed(value, cleaned)}")
                if apply:
                    setattr(row, field, cleaned)  # the validator cleans again; same result
        if apply:
            await db.commit()
    print(f"{changed} field(s) {'cleaned' if apply else 'to clean (dry run; add --apply)'}")


if __name__ == "__main__":
    asyncio.run(main())
