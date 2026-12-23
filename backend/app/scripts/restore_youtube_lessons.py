"""Puts a lesson's YouTube video back after a move to Blob (P8-27), the way back for `claim_youtube_lessons`.

For each lesson whose pipeline row keeps a YouTube id (claimed or already switched to its Blob video), the lesson
plays that YouTube video again, its Blob upload is deleted and the claim is released. Other lessons are skipped.
Prints lesson ids and outcomes, never video links.

Usage:
  python -m app.scripts.restore_youtube_lessons <lesson_id> [<lesson_id> ...] [--apply]
  python -m app.scripts.restore_youtube_lessons --course <slug> [--apply]
Without --apply it only says what it would do.
"""
import asyncio
import sys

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
        results = await vp.restore_youtube_lessons(db, ids, apply=apply)
    report(results, apply, "YouTube video back", "would put back")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
