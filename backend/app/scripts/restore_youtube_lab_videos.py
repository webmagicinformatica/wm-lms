"""Puts a lab's old YouTube walkthrough back (P8-40), the way back for `clear_youtube_lab_videos`.

For each lab with a saved YouTube id that still has no video, the lab plays that YouTube video again. A lab that
has a video now (a re-made one, or one set by hand) is skipped and never overwritten. The saved id stays. Prints lab
ids, titles and a short fingerprint of each YouTube id, never the video links.

Usage:
  python -m app.scripts.restore_youtube_lab_videos <lab_id> [<lab_id> ...] [--apply]
  python -m app.scripts.restore_youtube_lab_videos --course <slug> [--course <slug> ...] [--apply]
  python -m app.scripts.restore_youtube_lab_videos --all [--apply]     (every lab with a saved YouTube id)
Without --apply it only says what it would do.
"""
import asyncio
import sys

from app.database import AsyncSessionLocal
from app.scripts._lab_args import describe, lab_ids_from_args, report, saved_youtube_labs
from app.services import video_pipeline as vp


async def main(argv: list[str]) -> int:
    async with AsyncSessionLocal() as db:
        ids, apply, msgs = await lab_ids_from_args(db, argv, saved_youtube_labs)
        for m in msgs:
            print(m)
        if ids is None:
            print(__doc__)
            return 1
        labels = await describe(db, ids)
        results = await vp.restore_youtube_lab_videos(db, ids, apply=apply)
    report(results, labels, apply, "YouTube video back", "would put back")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
