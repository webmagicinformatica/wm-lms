"""Fills a learning path's page fields and sets its course order (REV-FDE-05).

Reads backend/app/scripts/data/learning_paths/<slug>.json:
  outcomes (list), audience, prerequisites (text, one point per line),
  faqs (list of {question, answer}), courses (list of {slug, stage}).
A key that is missing is left as it is. `courses` must list exactly the
courses already in the path (it only reorders them and sets their stage
labels; it never adds or removes a course). Prints the old and new values.
Dry run unless --apply.

Usage: python -m app.scripts.update_learning_path <slug> [--apply]
"""

import asyncio
import json
import sys
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.learning_path import LearningPath, LearningPathCourse
from app.schemas.learning_path import LearningPathFaq

DATA_DIR = Path(__file__).parent / "data" / "learning_paths"


def load(slug: str) -> dict:
    path = DATA_DIR / f"{slug}.json"
    if not path.is_file():
        raise SystemExit(f"No data file {path.name}")
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("slug") != slug:
        raise SystemExit(f"{path.name} is for {data.get('slug')!r}, not {slug!r}")
    if "faqs" in data:
        # Same limits as the admin form.
        data["faqs"] = [LearningPathFaq(**f).model_dump() for f in data["faqs"]]
        if any(not f["question"].strip() or not f["answer"].strip() for f in data["faqs"]):
            raise SystemExit("Every FAQ needs a question and an answer")
    for course in data.get("courses", []):
        if len((course.get("stage") or "").strip()) > 120:
            raise SystemExit(f"Stage label over 120 characters for {course.get('slug')}")
    return data


def show(label: str, old: object, new: object) -> None:
    if old == new:
        print(f"= {label}: unchanged")
        return
    print(f"~ {label}:")
    print(f"    old: {json.dumps(old, ensure_ascii=False)}")
    print(f"    new: {json.dumps(new, ensure_ascii=False)}")


async def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--apply"]
    apply = "--apply" in sys.argv[1:]
    if len(args) != 1:
        raise SystemExit("Usage: update_learning_path <slug> [--apply]")
    slug = args[0]
    data = load(slug)

    async with AsyncSessionLocal() as db:
        path = await db.scalar(
            select(LearningPath)
            .where(LearningPath.slug == slug)
            .options(selectinload(LearningPath.items).selectinload(LearningPathCourse.course))
        )
        if path is None:
            raise SystemExit(f"Learning path {slug!r} not found")
        print(f"{path.title} ({slug}), status {path.status.value}")

        for field in ("outcomes", "audience", "prerequisites", "faqs"):
            if field in data:
                show(field, getattr(path, field), data[field])
                setattr(path, field, data[field])

        if "courses" in data:
            by_slug = {item.course.slug: item for item in path.items}
            wanted = [c["slug"] for c in data["courses"]]
            if sorted(wanted) != sorted(by_slug) or len(set(wanted)) != len(wanted):
                missing = sorted(set(by_slug) - set(wanted))
                extra = sorted(set(wanted) - set(by_slug))
                raise SystemExit(
                    f"courses must list exactly the path's courses; not listed: {missing}, not in the path: {extra}"
                )
            old = [(i.course.slug, i.stage) for i in sorted(path.items, key=lambda i: i.order)]
            new = [(c["slug"], (c.get("stage") or "").strip() or None) for c in data["courses"]]
            show("courses (slug, stage) in order", old, new)
            for order, (course_slug, stage) in enumerate(new):
                by_slug[course_slug].order = order
                by_slug[course_slug].stage = stage

        if apply:
            await db.commit()
            print("Saved.")
        else:
            await db.rollback()
            print("Dry run: nothing saved. Run again with --apply to save.")


if __name__ == "__main__":
    asyncio.run(main())
