"""Fills a learning path's page and its course list (REV-FDE-05, extended in PATH-03).

Reads backend/app/scripts/data/learning_paths/<slug>.json:
  title, description, outcomes (list), audience, prerequisites (text, one point per line),
  faqs (list of {question, answer}), job_roles (list of {title, summary, experience}),
  job_keywords (list), price (the whole path in one payment, INR; career tracks only;
  null stops selling it), courses (list of {slug, stage}, in order), remove (list of slugs),
  create ({title, kind, description, category}: only used when the path doesn't exist yet).
A key that is missing is left as it is. `courses` is the full list in order: courses not on
the path yet are added (Published or Coming soon only); a course on the path that the file
doesn't list stops the run unless it is named under `remove`. Prints the old and new values.
Dry run unless --apply.

Usage: python -m app.scripts.update_learning_path <slug> [<slug> ...] [--apply]
       python -m app.scripts.update_learning_path --all [--apply]
"""

import asyncio
import json
import sys
from decimal import Decimal
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus
from app.models.taxonomy import Category
from app.schemas.learning_path import LearningPathFaq
from app.scripts._path_steps import apply_courses, check_courses, check_roles, set_fields

DATA_DIR = Path(__file__).parent / "data" / "learning_paths"
FIELDS = ("title", "description", "outcomes", "audience", "prerequisites", "faqs", "job_roles", "job_keywords", "price")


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
    if "title" in data and not (data["title"] or "").strip():
        raise SystemExit("title can't be blank")
    if data.get("price") is not None:
        if isinstance(data["price"], bool) or not isinstance(data["price"], int) or not 1 <= data["price"] <= 99999999:
            raise SystemExit("price must be a whole number of rupees, 1 or more (or null)")
        data["price"] = Decimal(data["price"])
    check_courses(data)
    check_roles(data)
    return data


async def update(db, slug: str, data: dict) -> None:
    path = await db.scalar(
        select(LearningPath)
        .where(LearningPath.slug == slug)
        .options(selectinload(LearningPath.items).selectinload(LearningPathCourse.course))
    )
    if path is None:
        create = data.get("create")
        if not create:
            raise SystemExit(f"Learning path {slug!r} not found (add a \"create\" block to make it)")
        category = None
        if create.get("category"):
            category = await db.scalar(select(Category).where(Category.slug == create["category"]))
            if category is None:
                raise SystemExit(f"No category {create['category']!r}")
        path = LearningPath(
            title=create["title"],
            slug=slug,
            description=create.get("description"),
            kind=LearningPathKind(create.get("kind", "TECHNOLOGY")),
            status=LearningPathStatus(create.get("status", "PUBLISHED")),
            category_id=category.id if category else None,
            items=[],
        )
        db.add(path)
        print(f"+ creates learning path {slug!r} ({path.kind.value}, {path.status.value})")
    else:
        print(f"{path.title} ({slug}), status {path.status.value}")

    if data.get("price") is not None and path.kind != LearningPathKind.CAREER_TRACK:
        raise SystemExit(f"{slug}: only career tracks can have a price")
    set_fields(path, data, FIELDS)
    await apply_courses(
        db,
        path.items,
        data,
        lambda course, order, stage: LearningPathCourse(course=course, course_id=course.id, order=order, stage=stage),
    )


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    apply = "--apply" in sys.argv[1:]
    if "--all" in sys.argv[1:]:
        args = sorted(p.stem for p in DATA_DIR.glob("*.json"))
    if not args:
        raise SystemExit("Usage: update_learning_path <slug> [<slug> ...] | --all [--apply]")
    datas = {slug: load(slug) for slug in args}  # check every file before touching the database

    async with AsyncSessionLocal() as db:
        for slug, data in datas.items():
            print()
            await update(db, slug, data)
            await db.flush()
        if apply:
            await db.commit()
            print("\nSaved.")
        else:
            await db.rollback()
            print("\nDry run: nothing saved. Run again with --apply to save.")


if __name__ == "__main__":
    asyncio.run(main())
