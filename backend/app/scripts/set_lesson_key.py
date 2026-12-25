"""Gives a keyless lesson its content-library key, so the course importer can update it (OC5-05).

The importer never keys a keyless lesson that several courses share (matched by title, it says "it keeps no key (set
one by hand)"), so its notes stay as they were. This sets that key by hand. After it, the next import of any course
whose bundle names the key updates the lesson in place: same lesson id, so every course that links it sees the change.

Refuses when the lesson is missing, the key is not a library key (letters, digits, dot, dash, underscore), another
lesson already holds the key, or the lesson already has a different key.

Usage:
  python -m app.scripts.set_lesson_key <lesson_id> <key> [--apply]
Without --apply it only says what it would do.
"""
import asyncio
import re
import sys
import uuid

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Lesson

KEY_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$")


async def set_lesson_key(db, lesson_id: uuid.UUID, key: str, *, apply: bool) -> str:
    """Returns the outcome: "set", "would set", "already set", or a reason starting with "refused"."""
    if not KEY_RE.match(key):
        return f"refused: {key!r} is not a library key"
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        return "refused: no such lesson"
    if lesson.key == key:
        return "already set"
    if lesson.key is not None:
        return f"refused: the lesson already has key {lesson.key!r}"
    holder = await db.scalar(select(Lesson.id).where(Lesson.key == key))
    if holder is not None:
        return f"refused: lesson {holder} already holds {key!r}"
    if not apply:
        return "would set"
    lesson.key = key
    await db.commit()
    return "set"


async def main(argv: list[str]) -> int:
    apply = "--apply" in argv
    args = [a for a in argv if a != "--apply"]
    if len(args) != 2:
        print(__doc__)
        return 1
    try:
        lesson_id = uuid.UUID(args[0])
    except ValueError:
        print(f"Not a lesson id: {args[0]}")
        return 1
    async with AsyncSessionLocal() as db:
        outcome = await set_lesson_key(db, lesson_id, args[1], apply=apply)
        title = (await db.scalar(select(Lesson.title).where(Lesson.id == lesson_id))) or "?"
    print(f"lesson {lesson_id} {title[:70]}: {outcome}")
    if outcome == "would set":
        print("dry run; add --apply to save")
    return 1 if outcome.startswith("refused") else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
