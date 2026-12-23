"""Free previews for every course (owner, 23 Dec 2026, BLUEPRINT v53): lesson 1 and lab 1 of each Published and
Coming-soon course become free previews, so anyone (logged out included) can open them once the course is Published.

"Lesson 1" is the first lesson in course order and "lab 1" the first lab (see app.services.free_previews); a course
with no lab gets only the lesson. Flags are only switched on; previews set by hand stay and are listed. A lesson or
lab row shared with other courses is a preview in those courses too; the script says where.

A dry run by default: prints every course and what would change. Add `--apply` to save. Safe to re-run.

Usage: python -m app.scripts.set_free_previews [<slug> ...] [--apply]
  (no slugs: every Published and Coming-soon course)
"""

import asyncio
import sys

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus, Section, SectionLesson
from app.models.lab import CourseLabAttachment
from app.services.free_previews import ensure_free_previews, preview_load_options

STATUSES = (CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)


async def _also_in(db, course: Course, lesson, lab) -> list[str]:
    """Other courses that use the same lesson or lab row (the flag applies there too)."""
    notes = []
    if lesson is not None:
        rows = (await db.execute(
            select(Course.slug).join(Section, Section.course_id == Course.id)
            .join(SectionLesson, SectionLesson.section_id == Section.id)
            .where(SectionLesson.lesson_id == lesson.id, Course.id != course.id).distinct()
        )).scalars().all()
        if rows:
            notes.append(f"lesson 1 is shared with: {', '.join(sorted(rows))}")
    if lab is not None:
        rows = (await db.execute(
            select(Course.slug).join(CourseLabAttachment, CourseLabAttachment.course_id == Course.id)
            .where(CourseLabAttachment.lab_id == lab.id, Course.id != course.id).distinct()
        )).scalars().all()
        if rows:
            notes.append(f"lab 1 is shared with: {', '.join(sorted(rows))}")
    return notes


async def run(slugs: list[str], apply: bool) -> int:
    """Returns the number of flags switched on (or that would be)."""
    total = 0
    async with AsyncSessionLocal() as db:
        query = select(Course).options(*preview_load_options()).order_by(Course.slug)
        if slugs:
            query = query.where(Course.slug.in_(slugs))
        else:
            query = query.where(Course.status.in_(STATUSES))
        courses = (await db.scalars(query)).all()
        missing = sorted(set(slugs) - {c.slug for c in courses})
        refused = [f"{c.slug} is {c.status.value}" for c in courses if c.status not in STATUSES]
        if missing or refused:
            raise SystemExit("nothing changed:\n  " + "\n  ".join(
                [f"{s}: not found" for s in missing] + [f"{r}; only Published and Coming-soon courses" for r in refused]))

        for course in courses:
            plan = ensure_free_previews(course)
            total += len(plan.changes)
            lesson = repr(plan.lesson.title) if plan.lesson is not None else "none (no lessons)"
            lab = repr(plan.lab.title) if plan.lab is not None else "none (no labs)"
            print(f"{course.slug} ({course.status.value}): lesson 1 {lesson}; lab 1 {lab}")
            for change in plan.changes:
                print(f"  change: {change}")
            if not plan.changes:
                print("  no change")
            for other in plan.other_previews:
                print(f"  also a preview (left as it is): {other}")
            for note in await _also_in(db, course, plan.lesson, plan.lab):
                print(f"  note: {note}")

        if apply:
            await db.commit()
            print(f"saved: {total} free preview(s) switched on across {len(courses)} course(s)")
        else:
            await db.rollback()
            print(f"dry run: {total} free preview(s) would be switched on across {len(courses)} course(s); "
                  "nothing saved (add --apply)")
    return total


def main(argv: list[str]) -> None:
    apply = "--apply" in argv
    slugs = [a for a in argv if a != "--apply"]
    if any(a.startswith("-") for a in slugs):
        raise SystemExit(__doc__.split("Usage: ")[1].strip())
    asyncio.run(run(slugs, apply))


if __name__ == "__main__":
    main(sys.argv[1:])
