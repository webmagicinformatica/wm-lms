"""Sets course prices and, when asked, publishes Coming-soon courses the way an admin publish does (owner, 20 Dec).

Each item is `<slug> <price>` or `<slug> <price> publish`, separated by spaces; the price is in the course's currency (INR), e.g. 99 or
129.50. A dry run by default: it prints old -> new for every item and changes nothing; add `--apply` to save.

- Only Coming soon and Published courses are accepted; a draft or archived course, an unknown slug, a bad price or
  `publish` on anything but a Coming-soon or Published course stops the whole run before anything changes.
- `publish` sets the status to PUBLISHED and sends the launch announcement once (the "Notify me" waitlist email and
  the new-course push), exactly as publishing from the admin course editor does; a course that was already announced
  isn't announced again. The script waits for the emails and push to finish before it exits.
- Every listed course also gets its free previews (owner, 23 Dec, BLUEPRINT v53): lesson 1 and lab 1 are switched on
  if they aren't already (app.services.free_previews), and printed.
- Safe to re-run: an item that already has its price, status and previews changes nothing.

Usage: python -m app.scripts.set_course_price_and_publish linux-for-beginners 99 publish azure-foundation 129 [--apply]
"""

import asyncio
import sys
from decimal import Decimal, InvalidOperation

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus
from app.services.free_previews import ensure_free_previews_for
from app.services.notifications import announce_new_course

ALLOWED = (CourseStatus.COMING_SOON, CourseStatus.PUBLISHED)


def parse(tokens: list[str]) -> list[tuple[str, Decimal, bool]]:
    """`<slug> <price> [publish]` repeated (the setup-script workflow allows only letters, digits, spaces and . - _)."""
    out, problems = [], []
    i = 0
    while i < len(tokens):
        slug = tokens[i]
        if i + 1 >= len(tokens):
            problems.append(f"{slug!r}: a price must follow the course slug")
            break
        raw = tokens[i + 1]
        publish = i + 2 < len(tokens) and tokens[i + 2] == "publish"
        i += 3 if publish else 2
        try:
            price = Decimal(raw)
        except InvalidOperation:
            problems.append(f"{slug} {raw}: the price must be a number")
            continue
        if not slug or slug == "publish" or not price.is_finite() or price < 0 or price > Decimal("99999999") \
                or price != price.quantize(Decimal("0.01")):
            problems.append(f"{slug} {raw}: expected <slug> <price 0 or more, at most 2 decimals> [publish]")
            continue
        out.append((slug, price, publish))
    if len({slug for slug, _, _ in out}) != len(out):
        problems.append("a course is listed twice")
    if problems:
        raise SystemExit("nothing changed:\n  " + "\n  ".join(problems))
    return out


async def run(items: list[tuple[str, Decimal, bool]], apply: bool) -> list[str]:
    """Returns the slugs that were published (to announce)."""
    to_announce: list = []
    async with AsyncSessionLocal() as db:
        courses = {}
        problems = []
        for slug, _, _ in items:
            course = await db.scalar(select(Course).where(Course.slug == slug).with_for_update())
            if course is None:
                problems.append(f"{slug}: not found")
            elif course.status not in ALLOWED:
                problems.append(f"{slug}: is {course.status.value}; only Coming soon and Published courses are changed")
            courses[slug] = course
        if problems:
            raise SystemExit("nothing changed:\n  " + "\n  ".join(problems))

        for slug, price, publish in items:
            course = courses[slug]
            changes = []
            if course.price != price:
                changes.append(f"price {course.price} -> {price} {course.currency}")
                course.price = price
            if publish and course.status != CourseStatus.PUBLISHED:
                changes.append(f"status {course.status.value} -> PUBLISHED")
                course.status = CourseStatus.PUBLISHED
            if publish and course.new_course_notified_at is None:
                changes.append("launch announcement (waitlist email and push)")
                to_announce.append(course.id)
            previews = await ensure_free_previews_for(db, course.id)
            changes += previews.changes
            print(f"{slug}: " + ("; ".join(changes) if changes else "no change"))

        if apply:
            await db.commit()
        else:
            await db.rollback()
            print("dry run: nothing saved (add --apply)")
            return []

    for course_id in to_announce:
        await announce_new_course(course_id)
    # announce_new_course queues the waitlist emails as background tasks: let them finish before the process exits
    pending = [t for t in asyncio.all_tasks() if t is not asyncio.current_task()]
    if pending:
        await asyncio.gather(*pending, return_exceptions=True)
    return [str(i) for i in to_announce]


def main(argv: list[str]) -> None:
    apply = "--apply" in argv
    items = [a for a in argv if a != "--apply"]
    if not items:
        raise SystemExit(__doc__.split("Usage: ")[1].strip())
    announced = asyncio.run(run(parse(items), apply))
    if apply:
        print(f"saved; {len(announced)} launch announcement(s) sent")


if __name__ == "__main__":
    main(sys.argv[1:])
