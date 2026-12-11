"""Sets Admin → Site Features switches from the command line (same effect as
saving that page). Prints every switch before and after.

Usage (Actions → Run a course setup script → set_site_switches, args):
    python -m app.scripts.set_site_switches courses_visible off signups_enabled on emails_enabled off
Names: live_training_enabled, subscriptions_enabled, all_courses_free,
lesson_discussions_enabled, ai_assistant_enabled, premium_enabled,
courses_visible, signups_enabled, emails_enabled. Values: on/off.
The site picks the change up within ~30 seconds (public settings cache).
"""

import asyncio
import sys

from app.database import AsyncSessionLocal
from app.services.site_features import get_site_features

SWITCHES = [
    "live_training_enabled",
    "subscriptions_enabled",
    "all_courses_free",
    "lesson_discussions_enabled",
    "ai_assistant_enabled",
    "premium_enabled",
    "courses_visible",
    "signups_enabled",
    "emails_enabled",
]
VALUES = {"on": True, "off": False}


def show(features) -> str:
    return "  ".join(f"{n}={'on' if getattr(features, n) else 'off'}" for n in SWITCHES)


async def main() -> None:
    args = sys.argv[1:]
    if not args or len(args) % 2:
        print(__doc__)
        sys.exit(1)
    changes = {}
    for name, value in zip(args[::2], args[1::2]):
        if name not in SWITCHES or value.lower() not in VALUES:
            print(f"Unknown switch or value: {name} {value}")
            sys.exit(1)
        changes[name] = VALUES[value.lower()]
    async with AsyncSessionLocal() as db:
        features = await get_site_features(db)
        print("before:", show(features))
        for name, value in changes.items():
            setattr(features, name, value)
        await db.commit()
        print("after: ", show(features))


if __name__ == "__main__":
    asyncio.run(main())
