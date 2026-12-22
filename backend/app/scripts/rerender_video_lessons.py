"""Lets the video pipeline replace lessons' existing videos (P10-41), e.g. after job files changed.

The daily renderer only renders lessons without a video, and the LMS refuses a replacement more than 3 days after
attaching. This claims the named lessons for 7 days, but only lessons whose current video is the pipeline's own
attached Blob upload, with no other upload under way, used only in coming-soon, draft or published courses (other
videos are never touched). The live video stays until the new one is attached. Then the renderer makes the video
again: a daily run with `only` for one job file, or every video published before its `state/rerender.json` cutoff.

Usage:
  python -m app.scripts.rerender_video_lessons <lesson_id> [<lesson_id> ...] [--apply]
  python -m app.scripts.rerender_video_lessons --course <slug> [--course <slug> ...] [--apply]
  python -m app.scripts.rerender_video_lessons --all [--apply]     every lesson of every non-archived course
Without --apply it only says what it would do. Re-run it if a claim lapses (7 days) before the video is made.
"""
import asyncio
import sys
import uuid

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course, Section, SectionLesson
from app.services import video_pipeline as vp


async def _course_lessons(db, slugs: list[str] | None) -> tuple[list[uuid.UUID], list[str]]:
    """Lesson ids in course order for the given slugs (None: every course the pipeline works on)."""
    q = select(Course.id, Course.slug).where(Course.status.in_(vp.WORK_STATUSES))
    if slugs is not None:
        q = select(Course.id, Course.slug).where(Course.slug.in_(slugs))
    courses = (await db.execute(q.order_by(Course.slug))).all()
    missing = sorted(set(slugs or []) - {c.slug for c in courses})
    ids: list[uuid.UUID] = []
    for c in courses:
        rows = await db.scalars(
            select(SectionLesson.lesson_id).join(Section, Section.id == SectionLesson.section_id)
            .where(Section.course_id == c.id).order_by(Section.order, SectionLesson.order)
        )
        ids += list(rows)
    return list(dict.fromkeys(ids)), missing


async def main(argv: list[str]) -> int:
    apply = "--apply" in argv
    args = [a for a in argv if a != "--apply"]
    every = "--all" in args
    args = [a for a in args if a != "--all"]
    slugs: list[str] = []
    raw: list[str] = []
    i = 0
    while i < len(args):
        if args[i] == "--course" and i + 1 < len(args):
            slugs.append(args[i + 1])
            i += 2
            continue
        raw.append(args[i])
        i += 1
    if not (raw or slugs or every):
        print(__doc__)
        return 1
    try:
        ids = list(dict.fromkeys(uuid.UUID(a) for a in raw))
    except ValueError as exc:
        print(f"Not a lesson id: {exc}")
        return 1
    async with AsyncSessionLocal() as db:
        if slugs or every:
            more, missing = await _course_lessons(db, None if every else slugs)
            for s in missing:
                print(f"NOT FOUND course {s}")
            ids = list(dict.fromkeys(ids + more))
        results = await vp.claim_for_rerender(db, ids, apply=apply)
    claimed = [lid for lid, o in results if not o.startswith("skipped")]
    skipped: dict[str, int] = {}
    for lid, outcome in results:
        if outcome.startswith("skipped"):
            skipped[outcome] = skipped.get(outcome, 0) + 1
            if len(results) <= 50:
                print(f"{lid}: {outcome}")
        elif len(results) <= 50:
            print(f"{lid}: {outcome}")
    for outcome, n in sorted(skipped.items()):
        print(f"{n} {outcome}")
    print(f"{'claimed' if apply else 'would claim'} {len(claimed)} of {len(results)}" + ("" if apply else "; add --apply to save"))
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
