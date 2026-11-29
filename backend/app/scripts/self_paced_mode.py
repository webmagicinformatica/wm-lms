"""Switches the site to fully self-paced: live training (classrooms, events,
advisor calls, 1:1 sessions) off. Prints the settings before and after, so
the log doubles as a backup; turn it back on any time from Admin > Site
features. Safe to re-run.

Usage: docker compose exec backend python -m app.scripts.self_paced_mode
"""

import asyncio

from app.database import AsyncSessionLocal
from app.services.site_features import get_site_features


def show(label, f):
    print(
        f"{label}: live_training={f.live_training_enabled} subscriptions={f.subscriptions_enabled} "
        f"all_courses_free={f.all_courses_free} lesson_discussions={f.lesson_discussions_enabled}"
    )


async def main() -> None:
    async with AsyncSessionLocal() as db:
        features = await get_site_features(db)
        show("BEFORE", features)
        features.live_training_enabled = False
        await db.commit()
        show("AFTER ", features)


if __name__ == "__main__":
    asyncio.run(main())
