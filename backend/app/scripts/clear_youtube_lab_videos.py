"""Takes the old YouTube lab walkthrough videos off the site (P8-40, owner decision P8-39, 23 Dec 2026).

The old lab videos on YouTube carry the old dabeer.ai branding, so they come off the site until they are re-made.
For each lab whose video is a YouTube link, the YouTube id is saved on the lab's pipeline row and the lab's video is
cleared; the lab, its written guide and its duration stay. The video pipeline can then fill the lab like any lab
with no video. Other-language videos are left as is and reported. Nothing is deleted from YouTube;
`restore_youtube_lab_videos` puts a video back. Prints lab ids, titles and a short fingerprint of each YouTube id
(sha256, first 10 hex digits), never the video links (Actions logs are public and some videos are unlisted).

Usage:
  python -m app.scripts.clear_youtube_lab_videos <lab_id> [<lab_id> ...] [--apply]
  python -m app.scripts.clear_youtube_lab_videos --course <slug> [--course <slug> ...] [--apply]
  python -m app.scripts.clear_youtube_lab_videos --all [--apply]     (every lab with a YouTube video, in a course or not)
Without --apply it only says what it would do.
"""
import asyncio
import sys

from app.database import AsyncSessionLocal
from app.scripts._lab_args import describe, lab_ids_from_args, report, youtube_labs
from app.services import video_pipeline as vp


async def main(argv: list[str]) -> int:
    async with AsyncSessionLocal() as db:
        ids, apply, msgs = await lab_ids_from_args(db, argv, youtube_labs)
        for m in msgs:
            print(m)
        if ids is None:
            print(__doc__)
            return 1
        labels = await describe(db, ids)
        results = await vp.clear_youtube_lab_videos(db, ids, apply=apply)
    report(results, labels, apply, "cleared", "would clear")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
