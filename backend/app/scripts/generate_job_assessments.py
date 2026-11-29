"""Generates AI readiness assessments for published jobs that don't have a
ready one yet (or for all published jobs with --all), using the active
connection in Admin > AI Models. Prints a line per job.

Usage: docker compose exec backend python -m app.scripts.generate_job_assessments [--all]
"""

import asyncio
import sys

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.job import JobOpportunity, JobStatus
from app.models.job_assessment import JobAssessment
from app.services.job_assessments import generate_for_job


async def main() -> None:
    regenerate_all = "--all" in sys.argv
    async with AsyncSessionLocal() as db:
        jobs = list(await db.scalars(select(JobOpportunity).where(JobOpportunity.status == JobStatus.PUBLISHED)))
        ready = set(await db.scalars(select(JobAssessment.job_id).where(JobAssessment.status == "ready")))
    todo = [j for j in jobs if regenerate_all or j.id not in ready]
    print(f"{len(todo)} of {len(jobs)} published jobs to generate")
    for job in todo:
        await generate_for_job(job.id)
        async with AsyncSessionLocal() as db:
            a = await db.scalar(select(JobAssessment).where(JobAssessment.job_id == job.id))
        print(f"{a.status.upper():8} {job.title} @ {job.company_name}" + (f": {a.error}" if a.error else f" ({len(a.questions)} questions)"))


if __name__ == "__main__":
    asyncio.run(main())
