"""Lets the video pipeline replace labs' existing videos (LV-15), e.g. a lab re-recorded after its guide changed.

The LMS refuses a replacement more than 3 days after a lab's video was attached. This allows it for 7 days, but only
for labs whose current video is the pipeline's own attached Blob upload, with no other upload under way, used only in
coming-soon, draft or published courses (other videos are never touched). The live video stays until the new one is
attached; then `lab-render` (or `lab-publish`) with that lab_id attaches the new recording.

Usage:
  python -m app.scripts.rerender_video_labs <lab_id> [<lab_id> ...] [--apply]
  python -m app.scripts.rerender_video_labs --key <lab key> [--key <lab key> ...] [--apply]
Lab keys are the site's, e.g. azure-foundation.lab-capstone-shopkart-1. Without --apply it only says what it would
do. Run it again if the 7 days lapse before the new video is attached.
"""
import asyncio
import sys
import uuid

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.lab import Lab
from app.services import video_pipeline as vp


async def main(argv: list[str]) -> int:
    apply = "--apply" in argv
    args = [a for a in argv if a != "--apply"]
    keys: list[str] = []
    raw: list[str] = []
    i = 0
    while i < len(args):
        if args[i] == "--key":
            if i + 1 >= len(args) or args[i + 1].startswith("--"):
                print(__doc__)
                return 1
            keys.append(args[i + 1])
            i += 2
            continue
        raw.append(args[i])
        i += 1
    if not (raw or keys):
        print(__doc__)
        return 1
    try:
        ids = list(dict.fromkeys(uuid.UUID(a) for a in raw))
    except ValueError as exc:
        print(f"Not a lab id: {exc}")
        return 1
    async with AsyncSessionLocal() as db:
        if keys:
            found = dict((await db.execute(select(Lab.key, Lab.id).where(Lab.key.in_(keys)))).all())
            for k in keys:
                if k not in found:
                    print(f"NOT FOUND lab {k}")
            ids = list(dict.fromkeys(ids + [found[k] for k in keys if k in found]))
        results = await vp.claim_labs_for_rerender(db, ids, apply=apply)
    for lid, outcome in results:
        print(f"{lid}: {outcome}")
    claimed = sum(1 for _, o in results if not o.startswith("skipped"))
    print(f"{'claimed' if apply else 'would claim'} {claimed} of {len(results)}" + ("" if apply else "; add --apply to save"))
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
