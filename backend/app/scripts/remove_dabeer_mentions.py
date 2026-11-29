"""Removes the remaining public mentions of "dabeer" from stored course content (P2-35).

Found on the live site by `find_text Dabeer`: two course descriptions ("by dabeer.ai") and one lab step
(a notebook named "dabeer-ai-practice"). Private records (contacts, enquiries, logs, uploaded CV file
names) are not shown on the site and are left alone.

Dry run by default; pass --apply to save.
Usage: python -m app.scripts.remove_dabeer_mentions [--apply]
"""

import asyncio
import re
import sys

from sqlalchemy import Enum, String, Text, select

from app.database import AsyncSessionLocal
from app.models.course import Course, Lesson
from app.models.lab import Lab

# Order matters: the specific phrases first, then any leftover "dabeer.ai".
REPLACEMENTS = [
    (re.compile(r"\bby dabeer\.ai\b", re.I), "by WebMagic Informatica"),
    (re.compile(r"dabeer-ai-practice", re.I), "ai-practice"),
    (re.compile(r"\bdabeer\.ai\b", re.I), "WebMagic Informatica"),
]
MODELS = [Course, Lesson, Lab]


def scrub(text: str) -> str:
    for pattern, new in REPLACEMENTS:
        text = pattern.sub(new, text)
    return text


async def main() -> None:
    apply = "--apply" in sys.argv
    changed = 0
    async with AsyncSessionLocal() as db:
        for model in MODELS:
            cols = [c.key for c in model.__table__.columns if isinstance(c.type, (String, Text)) and not isinstance(c.type, Enum)]
            for row in (await db.scalars(select(model))).all():
                for col in cols:
                    value = getattr(row, col)
                    if not isinstance(value, str) or "dabeer" not in value.lower():
                        continue
                    new = scrub(value)
                    if new == value:
                        print(f"LEFT  {model.__tablename__}.{col} id={row.id} (no rule matched; edit by hand)")
                        continue
                    changed += 1
                    print(f"{'FIX ' if apply else 'WOULD FIX'} {model.__tablename__}.{col} id={row.id}")
                    if apply:
                        setattr(row, col, new)
        if apply:
            await db.commit()
    print(f"{changed} field(s) {'updated' if apply else 'to update (dry run; add --apply)'}")


if __name__ == "__main__":
    asyncio.run(main())
