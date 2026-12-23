"""Uploads course cover images and sets them on the courses (P6-16, CI-01).

Covers live in app/scripts/data/course_images/<course-slug>.jpg (1280x720, the
house style; made with docs/design/course-images/render.js). Each one is
uploaded to blob storage under course-images/ (same place as covers uploaded in
the admin) and set as the course's image. The share image
(/courses/<slug>/opengraph-image) is generated from it automatically.

A course that already has a cover is left alone unless --replace is given, so
a cover chosen in the admin is never overwritten by accident.

Usage:
  python -m app.scripts.set_course_images [slug ...] [--replace]
      Pass course slugs to do only those; with none, every image in the folder.
  python -m app.scripts.set_course_images --missing
      Read-only: lists published, coming-soon and draft courses with no cover,
      with their tools and section titles (to pick the cover's icons).
"""

import asyncio
import hashlib
import sys
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus
from app.services.storage import upload_bytes

FOLDER = Path(__file__).parent / "data" / "course_images"


async def list_missing() -> None:
    async with AsyncSessionLocal() as db:
        courses = list(await db.scalars(
            select(Course)
            .where(Course.status != CourseStatus.ARCHIVED)
            .options(selectinload(Course.tools), selectinload(Course.sections))
            .order_by(Course.status, Course.slug)
        ))
        missing = [c for c in courses if not c.thumbnail_url]
        have = len(courses) - len(missing)
        print(f"{len(missing)} courses without a cover ({have} have one)")
        for c in missing:
            local = "file ready" if (FOLDER / f"{c.slug}.jpg").exists() else "no file"
            print(f"\n[{c.status.value}] {c.slug} ({local})\n  title: {c.title}")
            tools = ", ".join(f"{t.name} [{t.kind.value}]" for t in c.tools)
            print(f"  tools: {tools or '-'}")
            for s in c.sections:
                print(f"  - {s.title}")


async def main() -> None:
    args = sys.argv[1:]
    if "--missing" in args:
        await list_missing()
        return
    replace = "--replace" in args
    wanted = {a for a in args if not a.startswith("--")}
    files = sorted(p for p in FOLDER.glob("*.jpg") if not wanted or p.stem in wanted)
    async with AsyncSessionLocal() as db:
        for f in files:
            course = await db.scalar(select(Course).where(Course.slug == f.stem))
            if course is None:
                print(f"NOT FOUND course {f.stem}; skipped")
                continue
            if course.thumbnail_url and not replace:
                print(f"{f.stem}: already has a cover; skipped (pass --replace to overwrite)")
                continue
            data = f.read_bytes()
            digest = hashlib.sha256(data).hexdigest()[:10]
            url = await asyncio.to_thread(upload_bytes, f"course-images/{f.stem}-{digest}.jpg", data, "image/jpeg")
            course.thumbnail_url = url
            print(f"{f.stem}: cover set")
        await db.commit()


if __name__ == "__main__":
    asyncio.run(main())
