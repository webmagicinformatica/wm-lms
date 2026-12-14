"""Claims every lesson of the given courses that still needs a video, so the renderer's uploads are accepted.

The LMS only accepts a video upload for a lesson with a live claim (7 days). The renderer's daily run doesn't
claim; this does it for whole courses whose job files were written by `tools.curriculum assign-ids`. It uses the
same claim code as `POST /api/video-pipeline/claim` (lessons with a video, a live claim, too little text or used
in an archived course are skipped). Re-run it if a claim lapses before the video is made.
Usage: python -m app.scripts.claim_video_lessons <slug> [<slug> ...]
"""

import asyncio
import sys

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course
from app.services import video_pipeline as vp
from app.services.course_studio.settings import get_studio_settings


async def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: claim_video_lessons <slug> [<slug> ...]")
        sys.exit(1)
    async with AsyncSessionLocal() as db:
        s = await get_studio_settings(db)
        total = 0
        for slug in sys.argv[1:]:
            course = await db.scalar(select(Course).where(Course.slug == slug))
            if course is None:
                print(f"NOT FOUND {slug}")
                continue
            claimed = await vp.claim_lessons(db, s, 10000, course.id)
            total += len(claimed)
            print(f"{slug}: claimed {len(claimed)} lessons")
        print(f"total: {total} lessons claimed for 7 days")


if __name__ == "__main__":
    asyncio.run(main())
