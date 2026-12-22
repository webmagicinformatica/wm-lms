"""Lets the video pipeline replace lessons' existing videos (P10-41), e.g. after a job file changed.

The daily renderer only renders lessons without a video, and the LMS refuses a replacement more than 3 days after
attaching. This claims the named lessons for 7 days, but only lessons whose current video is the pipeline's own
Blob upload and that are used only in coming-soon, draft or published courses (other videos are never touched).
The live video stays until the new one is attached. Then run the renderer's daily workflow with `only` set to each
lesson's job file.

Usage: python -m app.scripts.rerender_video_lessons <lesson_id> [<lesson_id> ...] [--apply]
Without --apply it only says what it would do.
"""
import asyncio
import sys
import uuid

from app.database import AsyncSessionLocal
from app.services import video_pipeline as vp


async def main(argv: list[str]) -> int:
    apply = "--apply" in argv
    raw = [a for a in argv if a != "--apply"]
    if not raw:
        print(__doc__)
        return 1
    try:
        ids = list(dict.fromkeys(uuid.UUID(a) for a in raw))
    except ValueError as exc:
        print(f"Not a lesson id: {exc}")
        return 1
    async with AsyncSessionLocal() as db:
        results = await vp.claim_for_rerender(db, ids, apply=apply)
    for lesson_id, outcome in results:
        print(f"{lesson_id}: {outcome}")
    claimed = sum(1 for _, o in results if not o.startswith("skipped"))
    print(f"{'claimed' if apply else 'would claim'} {claimed} of {len(results)}" + ("" if apply else "; add --apply to save"))
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
