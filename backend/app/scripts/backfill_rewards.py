"""One-off / occasional: award every milestone and achievement students are
already eligible for.

Milestones and achievements used to be (re)checked whenever a student opened
their milestones/achievements page. Those pages are read-only now -- awards
happen on the events that earn them (lesson completion, quiz submission,
certificate issue, enrollment; see app.services.rewards). Run this once after
deploying that change, and again after adding a new milestone/achievement
definition, so students whose progress predates it get it without waiting for
their next event. Safe to re-run: awarding is idempotent.

Usage: docker compose exec backend python -m app.scripts.backfill_rewards
"""

import asyncio

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.user import Role, User
from app.services.rewards import award_progress_rewards


async def main() -> None:
    async with AsyncSessionLocal() as db:
        users = list(await db.scalars(select(User).where(User.role.in_([Role.STUDENT, Role.ADMIN]))))
        milestones = achievements = 0
        for user in users:
            result = await award_progress_rewards(db, user)
            milestones += len(result.milestones)
            achievements += len(result.achievements)
        print(f"Checked {len(users)} users: awarded {milestones} milestones, {achievements} achievements")


if __name__ == "__main__":
    asyncio.run(main())
