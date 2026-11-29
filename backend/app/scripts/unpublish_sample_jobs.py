"""Unpublishes the four sample job postings that came with the site (Acme
Corp, CloudNine Systems, PixelForge, NeuralWorks AI): sets them to DRAFT, so
they disappear from the Jobs page but stay in Admin > Jobs (nothing deleted).

Usage: docker compose exec backend python -m app.scripts.unpublish_sample_jobs
"""

import asyncio

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.job import JobOpportunity, JobStatus

SAMPLE_COMPANIES = ["acme corp", "cloudnine systems", "pixelforge", "neuralworks ai"]


async def main() -> None:
    async with AsyncSessionLocal() as db:
        jobs = list(
            await db.scalars(select(JobOpportunity).where(func.lower(JobOpportunity.company_name).in_(SAMPLE_COMPANIES)))
        )
        for job in jobs:
            print(f"{job.status.value:9} -> DRAFT  {job.title} @ {job.company_name}")
            job.status = JobStatus.DRAFT
        await db.commit()
        print(f"{len(jobs)} sample job(s) unpublished")


if __name__ == "__main__":
    asyncio.run(main())
