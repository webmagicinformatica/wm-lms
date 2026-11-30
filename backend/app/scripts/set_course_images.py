"""Uploads course cover images and sets them on the courses (P6-16).

Covers live in app/scripts/data/course_images/<course-slug>.jpg (1280x720, the
house style; made with docs/design/course-images/render.js). Each one is
uploaded to blob storage under course-images/ (same place as covers uploaded in
the admin) and set as the course's image. The share image
(/courses/<slug>/opengraph-image) is generated from it automatically.

Pass course slugs to do only those; with none, every image in the folder.
Usage: python -m app.scripts.set_course_images [slug ...]
"""

import asyncio
import hashlib
import sys
from pathlib import Path

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course
from app.services.storage import upload_bytes

FOLDER = Path(__file__).parent / "data" / "course_images"


async def main() -> None:
    wanted = set(sys.argv[1:])
    files = sorted(p for p in FOLDER.glob("*.jpg") if not wanted or p.stem in wanted)
    async with AsyncSessionLocal() as db:
        for f in files:
            course = await db.scalar(select(Course).where(Course.slug == f.stem))
            if course is None:
                print(f"NOT FOUND course {f.stem}; skipped")
                continue
            data = f.read_bytes()
            digest = hashlib.sha256(data).hexdigest()[:10]
            url = await asyncio.to_thread(upload_bytes, f"course-images/{f.stem}-{digest}.jpg", data, "image/jpeg")
            course.thumbnail_url = url
            print(f"{f.stem}: {url}")
        await db.commit()


if __name__ == "__main__":
    asyncio.run(main())
