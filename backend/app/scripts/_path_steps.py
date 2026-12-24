"""Shared helpers for update_learning_path and update_certification_path (PATH-03).

Both pages hold an ordered list of courses with an optional stage label. A data file
lists the courses the page should have, in order. The helper:
- reorders the courses already there and sets their stage labels;
- adds listed courses that aren't there yet (the course must be Published or Coming soon);
- removes a course only when the data file names it under "remove" (so a typo can't
  silently drop a course).
"""

import json
from collections.abc import Callable

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course, CourseStatus

STAGE_MAX = 120


def show(label: str, old: object, new: object) -> None:
    if old == new:
        print(f"= {label}: unchanged")
        return
    print(f"~ {label}:")
    print(f"    old: {json.dumps(old, ensure_ascii=False, default=str)}")
    print(f"    new: {json.dumps(new, ensure_ascii=False, default=str)}")


def check_courses(data: dict) -> None:
    seen: set[str] = set()
    for course in data.get("courses", []):
        slug = course.get("slug")
        if not slug:
            raise SystemExit("Every course needs a slug")
        if slug in seen:
            raise SystemExit(f"{slug} is listed twice")
        seen.add(slug)
        if len((course.get("stage") or "").strip()) > STAGE_MAX:
            raise SystemExit(f"Stage label over {STAGE_MAX} characters for {slug}")
    clash = seen & set(data.get("remove", []))
    if clash:
        raise SystemExit(f"Listed and removed at once: {sorted(clash)}")


async def apply_courses(
    db: AsyncSession,
    items: list,
    data: dict,
    make_item: Callable[[Course, int, str | None], object],
) -> None:
    """Sets order/stage, adds and removes items. `items` is the page's item list
    (each with .course, .order, .stage); `make_item` builds a new item."""
    if "courses" not in data:
        return
    by_slug = {item.course.slug: item for item in items}
    wanted = [(c["slug"], (c.get("stage") or "").strip() or None) for c in data["courses"]]
    remove = set(data.get("remove", []))

    unlisted = sorted(set(by_slug) - {s for s, _ in wanted} - remove)
    if unlisted:
        raise SystemExit(
            f"These courses are on the page but not in the data file: {unlisted}. "
            'List them, or name them under "remove" to take them off.'
        )

    to_add = [s for s, _ in wanted if s not in by_slug]
    found: dict[str, Course] = {}
    if to_add:
        rows = await db.scalars(select(Course).where(Course.slug.in_(to_add)))
        found = {c.slug: c for c in rows}
        missing = sorted(set(to_add) - set(found))
        if missing:
            raise SystemExit(f"No such course: {missing}")
        hidden = sorted(s for s, c in found.items() if c.status not in (CourseStatus.PUBLISHED, CourseStatus.COMING_SOON))
        if hidden:
            raise SystemExit(f"Only Published or Coming-soon courses can be added; not: {hidden}")

    old = [(i.course.slug, i.stage) for i in sorted(items, key=lambda i: i.order)]
    show("courses (slug, stage) in order", old, wanted)
    if to_add:
        print(f"+ adds: {to_add}")
    gone = sorted(remove & set(by_slug))
    if gone:
        print(f"- removes: {gone}")
    for s in sorted(remove - set(by_slug)):
        print(f"  (remove: {s} is not on the page; ignored)")

    for item in list(items):
        if item.course.slug in remove:
            items.remove(item)
            await db.delete(item)
    for order, (slug, stage) in enumerate(wanted):
        if slug in by_slug:
            by_slug[slug].order = order
            by_slug[slug].stage = stage
        else:
            items.append(make_item(found[slug], order, stage))


def check_roles(data: dict) -> None:
    """Same limits as the admin form (PATH-08): up to 6 roles, up to 12 keywords."""
    roles = data.get("job_roles")
    if roles is not None:
        if len(roles) > 6:
            raise SystemExit("At most 6 job roles")
        for r in roles:
            title, summary, exp = (r.get("title") or "").strip(), (r.get("summary") or "").strip(), (r.get("experience") or "").strip()
            if not title or len(title) > 80 or len(summary) > 200 or len(exp) > 40:
                raise SystemExit(f"Job role needs a title ≤ 80, summary ≤ 200, experience ≤ 40: {r}")
        data["job_roles"] = [
            {"title": r["title"].strip(), "summary": (r.get("summary") or "").strip(), "experience": (r.get("experience") or "").strip()}
            for r in roles
        ]
    kws = data.get("job_keywords")
    if kws is not None:
        kws = [k.strip().lower() for k in kws if k and k.strip()]
        if len(kws) > 12 or any(len(k) > 40 for k in kws):
            raise SystemExit("At most 12 job keywords, each ≤ 40 characters")
        data["job_keywords"] = list(dict.fromkeys(kws))


def set_fields(obj: object, data: dict, fields: tuple[str, ...]) -> None:
    for field in fields:
        if field not in data:
            continue
        if not hasattr(type(obj), field):
            raise SystemExit(f"This site version has no {field!r} field yet; deploy the code that adds it first")
        show(field, getattr(obj, field), data[field])
        setattr(obj, field, data[field])
