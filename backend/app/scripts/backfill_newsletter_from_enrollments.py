"""Adds every student with an active enrollment to the newsletter list.

From now on enrolling does this automatically (services.enrollment); this
catches up everyone who enrolled before. Safe to re-run: emails already on
the list are skipped. Prints how many were added.

Usage: docker compose exec backend python -m app.scripts.backfill_newsletter_from_enrollments
"""

import asyncio

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.newsletter import NewsletterSubscriber
from app.models.user import User


async def main() -> None:
    async with AsyncSessionLocal() as db:
        emails = {
            e.strip().lower()
            for e in await db.scalars(
                select(User.email)
                .join(Enrollment, Enrollment.user_id == User.id)
                .where(Enrollment.status == EnrollmentStatus.ACTIVE)
                .distinct()
            )
            if e and e.strip()
        }
        existing = {e.lower() for e in await db.scalars(select(NewsletterSubscriber.email))}
        new = sorted(emails - existing)
        for email in new:
            db.add(NewsletterSubscriber(email=email))
        await db.commit()
        print(f"enrolled students: {len(emails)}; already subscribed: {len(emails & existing)}; added: {len(new)}")
        print(f"newsletter list now: {len(existing) + len(new)}")


if __name__ == "__main__":
    asyncio.run(main())
