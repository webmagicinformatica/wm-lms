"""One-off / occasional: issue every certificate and award every milestone
and achievement students are already eligible for.

Milestones and achievements used to be (re)checked whenever a student opened
their milestones/achievements page. Those pages are read-only now -- awards
happen on the events that earn them (lesson completion, quiz submission,
certificate issue, enrollment; see app.services.rewards). Run this once after
deploying that change, and again after adding a new milestone/achievement
definition, so students whose progress predates it get it without waiting for
their next event. Safe to re-run: awarding is idempotent.

Usage (production): GitHub Actions > Rewards backfill > Run workflow
(.github/workflows/rewards-backfill.yml runs it inside the backend container
on the VM). Locally: docker compose exec backend python -m app.scripts.backfill_rewards
"""

import asyncio
import logging

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.user import Role, User
from app.services.certificate import backfill_certificates_for_user
from app.services.rewards import award_progress_rewards

logger = logging.getLogger(__name__)


async def main() -> None:
    async with AsyncSessionLocal() as db:
        user_ids = list(
            await db.scalars(select(User.id).where(User.role.in_([Role.STUDENT, Role.ADMIN])))
        )
        certificates = milestones = achievements = 0
        for user_id in user_ids:
            # populate_existing: a rollback below expires every loaded object.
            user = await db.get(User, user_id, populate_existing=True)
            if user is None:
                continue
            # Certificates first: an issued certificate can itself earn a
            # milestone. The student certificates page no longer issues on
            # view, so this is the catch-up for completions that predate it.
            try:
                certificates += len(await backfill_certificates_for_user(db, user))
            except Exception:  # noqa: BLE001 -- one bad user must not stop the run
                logger.exception("certificate backfill failed for user %s", user_id)
                await db.rollback()
                user = await db.get(User, user_id, populate_existing=True)
            result = await award_progress_rewards(db, user)
            milestones += len(result.milestones)
            achievements += len(result.achievements)
        print(
            f"Checked {len(user_ids)} users: issued {certificates} certificates, "
            f"awarded {milestones} milestones, {achievements} achievements"
        )

if __name__ == "__main__":
    asyncio.run(main())
