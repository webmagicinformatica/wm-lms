"""Claims lessons whose video is a YouTube link, so the re-rendered Blob video can replace it (P8-27).

The old dabeer.ai courses (AI for Beginners, Prompting for Professionals, AI Builder, AWS Foundation, Docker) are
re-rendered from their own source with WebMagic branding and uploaded through the video pipeline API, which only
accepts a lesson with a live claim. This claims a lesson for 7 days when its video is a YouTube link and it is used
only in coming-soon, draft or published courses, and keeps the YouTube id on its pipeline row. The YouTube video
stays on the lesson until the new video is attached; `restore_youtube_lessons` puts it back. Prints lesson ids,
titles and a short fingerprint of each YouTube id (sha256, first 10 hex digits, to match lessons to their source
folders), never the video links (Actions logs are public and some videos are unlisted). Re-run it if a claim lapses
before the upload.

Usage:
  python -m app.scripts.claim_youtube_lessons <lesson_id> [<lesson_id> ...] [--apply]
  python -m app.scripts.claim_youtube_lessons --course <slug> [--course <slug> ...] [--apply]
Without --apply it only says what it would do.
"""
import asyncio
import hashlib
import sys

from sqlalchemy import select

from app.models.course import Lesson
from app.services.youtube import extract_youtube_video_id

from app.database import AsyncSessionLocal
from app.scripts._lesson_args import lesson_ids_from_args, report
from app.services import video_pipeline as vp


async def main(argv: list[str]) -> int:
    async with AsyncSessionLocal() as db:
        ids, apply, msgs = await lesson_ids_from_args(db, argv)
        for m in msgs:
            print(m)
        if ids is None:
            print(__doc__)
            return 1
        rows = {l.id: l for l in (await db.scalars(select(Lesson).where(Lesson.id.in_(ids)))).all()}
        for lid in ids:
            l = rows.get(lid)
            yid = extract_youtube_video_id((l.video_url if l else "") or "")
            fp = hashlib.sha256(yid.encode()).hexdigest()[:10] if yid else "-"
            print(f"lesson {lid} yt#{fp} {(l.title if l else '?')[:70]}")
        results = await vp.claim_youtube_lessons(db, ids, apply=apply)
    report(results, apply, "claimed for 7 days", "would claim")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
