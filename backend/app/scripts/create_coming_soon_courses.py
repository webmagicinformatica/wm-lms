"""Creates planned courses as Coming-soon pages (PATH-04).

Reads backend/app/scripts/data/coming_soon_courses/<slug>.json:
  title, description, price (INR), category (slug), tools (names), tags (names, existing only),
  highlights, who_this_is_for, prerequisites, learning_outcomes (lists), seo_title, seo_description.
A Coming-soon course has a public page with "Notify me", shows with a badge on learning paths
and certification pages, can't be bought, and isn't in the main catalog. It has no lessons;
a later course build imports them from wm-content into the same slug.

Never touches a Published, Draft or Archived course. A Coming-soon course that already exists
is only updated when it still has no sections (so a course already imported is left alone).
The instructor is the same as on the reference course (ai-builder). Dry run unless --apply.

Usage: python -m app.scripts.create_coming_soon_courses <slug> [<slug> ...] [--apply]
       python -m app.scripts.create_coming_soon_courses --all [--apply]
"""

import asyncio
import json
import sys
from decimal import Decimal
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus, Section
from app.models.taxonomy import Category, Tag, ToolKind
from app.scripts._path_steps import show
from app.services.taxonomy import get_or_create_tools

DATA_DIR = Path(__file__).parent / "data" / "coming_soon_courses"
REFERENCE_COURSE = "ai-builder"
LIST_FIELDS = ("highlights", "who_this_is_for", "prerequisites", "learning_outcomes")
TEXT_FIELDS = ("title", "description", "seo_title", "seo_description")


def load(slug: str) -> dict:
    path = DATA_DIR / f"{slug}.json"
    if not path.is_file():
        raise SystemExit(f"No data file {path.name}")
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("slug") != slug:
        raise SystemExit(f"{path.name} is for {data.get('slug')!r}, not {slug!r}")
    if not (data.get("title") or "").strip() or not (data.get("description") or "").strip():
        raise SystemExit(f"{slug}: title and description are required")
    price = Decimal(str(data.get("price", 0)))
    if price <= 0:
        raise SystemExit(f"{slug}: set a price (a ₹0 Coming-soon page reads as free)")
    data["price"] = price.quantize(Decimal("0.01"))
    if len(data["title"]) > 255 or len(data.get("seo_title") or "") > 255:
        raise SystemExit(f"{slug}: title over 255 characters")
    for field in LIST_FIELDS:
        if not isinstance(data.get(field, []), list):
            raise SystemExit(f"{slug}: {field} must be a list")
    return data


async def upsert(db, slug: str, data: dict, instructor_id) -> None:
    course = await db.scalar(
        select(Course).where(Course.slug == slug).options(selectinload(Course.tools), selectinload(Course.tags))
    )
    if course is not None:
        if course.status != CourseStatus.COMING_SOON:
            raise SystemExit(f"{slug} already exists as {course.status.value}; not touched")
        sections = await db.scalar(select(func.count()).select_from(Section).where(Section.course_id == course.id))
        if sections:
            print(f"= {slug}: Coming soon with {sections} sections already (imported); left alone")
            return
        print(f"{slug}: Coming soon, no lessons yet; updating")
    else:
        course = Course(slug=slug, status=CourseStatus.COMING_SOON, instructor_id=instructor_id, tools=[], tags=[])
        db.add(course)
        print(f"+ creates Coming-soon course {slug!r}")

    for field in TEXT_FIELDS:
        if field in data:
            show(field, getattr(course, field), data[field])
            setattr(course, field, data[field])
    old_price = Decimal(course.price).quantize(Decimal("0.01")) if course.price is not None else None
    show("price", str(old_price) if old_price is not None else None, str(data["price"]))
    course.price = data["price"]
    course.currency = "INR"
    for field in LIST_FIELDS:
        if field in data:
            show(field, getattr(course, field) or [], data[field])
            setattr(course, field, data[field])
    if data.get("category"):
        category = await db.scalar(select(Category).where(Category.slug == data["category"]))
        if category is None:
            raise SystemExit(f"{slug}: no category {data['category']!r}")
        course.category_id = category.id
    if "tools" in data:
        tools = await get_or_create_tools(db, data["tools"], ToolKind.TOOL)
        keep = [t for t in course.tools if t.kind != ToolKind.TOOL]
        show("tools", sorted(t.name for t in course.tools if t.kind == ToolKind.TOOL), sorted(t.name for t in tools))
        course.tools = keep + tools
    if "tags" in data:
        tags = list(await db.scalars(select(Tag).where(Tag.name.in_(data["tags"]))))
        unknown = sorted(set(data["tags"]) - {t.name for t in tags})
        if unknown:
            print(f"  (tags not found, skipped: {unknown})")
        course.tags = tags


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    apply = "--apply" in sys.argv[1:]
    if "--all" in sys.argv[1:]:
        args = sorted(p.stem for p in DATA_DIR.glob("*.json"))
    if not args:
        raise SystemExit("Usage: create_coming_soon_courses <slug> [<slug> ...] | --all [--apply]")
    datas = {slug: load(slug) for slug in args}

    async with AsyncSessionLocal() as db:
        ref = await db.scalar(select(Course).where(Course.slug == REFERENCE_COURSE))
        if ref is None:
            raise SystemExit(f"Reference course {REFERENCE_COURSE!r} not found")
        for slug, data in datas.items():
            print()
            await upsert(db, slug, data, ref.instructor_id)
            await db.flush()
        if apply:
            await db.commit()
            print("\nSaved.")
        else:
            await db.rollback()
            print("\nDry run: nothing saved. Run again with --apply to save.")


if __name__ == "__main__":
    asyncio.run(main())
