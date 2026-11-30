"""Adds companies to Admin -> Careers -> Job Feed -> Companies (owner, 30 Nov).

Reads app/scripts/data/job_sources.json: a list of {"company", "ats", "token"}.
Every board in it was checked on 30 Nov 2026 to be a real public job board
with open roles in India (or open to India/remote). Companies already in the
feed (same board) are skipped, so it's safe to run again. New ones are added
active; the next daily fetch (or "Fetch now") reads them.

Usage: python -m app.scripts.add_job_sources
"""

import asyncio
import json
from pathlib import Path

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.job_feed import ATS_KINDS, JobSource

DATA = Path(__file__).parent / "data" / "job_sources.json"


async def main() -> None:
    rows = json.loads(DATA.read_text())
    added = skipped = 0
    async with AsyncSessionLocal() as db:
        for row in rows:
            ats, token = row["ats"], row["token"]
            if ats not in ATS_KINDS:
                print(f"skip {row['company']}: unknown board type {ats}")
                continue
            exists = await db.scalar(
                select(JobSource.id).where(JobSource.ats == ats, func.lower(JobSource.board_token) == token.lower())
            )
            if exists is not None:
                skipped += 1
                continue
            db.add(JobSource(company_name=row["company"], ats=ats, board_token=token, is_active=True))
            added += 1
        await db.commit()
        total = await db.scalar(select(func.count(JobSource.id)))
    print(f"added {added}, already there {skipped}; the feed now has {total} companies")


if __name__ == "__main__":
    asyncio.run(main())
