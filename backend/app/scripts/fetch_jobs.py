"""Runs the jobs feed now: reads every active company's job board, closes
roles that are gone, and AI-reviews new ones (within the daily AI cap).
Adds the starter companies first if none exist. Same as "Fetch now" in
Admin > Job Feed & Approvals.

Usage: docker compose exec backend python -m app.scripts.fetch_jobs
"""

import asyncio

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.job_feed import JobSource
from app.services import job_feed


async def main() -> None:
    async with AsyncSessionLocal() as db:
        await job_feed.get_feed_settings(db)
        if not await db.scalar(select(func.count()).select_from(JobSource)):
            print("added", await job_feed.seed_starter_sources(db), "starter companies")
    print(await job_feed.run_feed())
    async with AsyncSessionLocal() as db:
        for s in await db.scalars(select(JobSource).order_by(JobSource.company_name)):
            print(f"{s.company_name:20} {s.ats:15} roles={s.last_total:5} matched={s.last_matched:4} {s.last_error or ''}")


if __name__ == "__main__":
    asyncio.run(main())
