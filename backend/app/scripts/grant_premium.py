"""Gives one learner Premium Career (e.g. a test account) without a payment.

Usage (Actions → Run a course setup script → grant_premium, "args" = user):
    python -m app.scripts.grant_premium <email or the part before @> [days, default 365]

- Matches exactly one user by full email, or by the part of the email before
  the "@". Refuses if there's no match or more than one.
- If the user already has Premium, the days are added to it; otherwise a new
  admin-granted (MANUAL) Premium pass is created. It shows in Admin →
  Premium & Subscriptions → Members' passes and Learners → Premium Members.
"""

import asyncio
import sys
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.subscription import (
    Subscription,
    SubscriptionPlan,
    SubscriptionSource,
    SubscriptionStatus,
)
from app.models.user import User
from app.services.premium import pass_price, premium_plan, premium_subscription


async def main() -> None:
    if len(sys.argv) < 2 or not sys.argv[1].strip():
        print("Give the user: grant_premium <email or name before @> [days]")
        sys.exit(1)
    who = sys.argv[1].strip().lower()
    days = int(sys.argv[2]) if len(sys.argv) > 2 else 365
    if not 1 <= days <= 3650:
        print("days must be between 1 and 3650")
        sys.exit(1)
    async with AsyncSessionLocal() as db:
        if "@" in who:
            users = list(await db.scalars(select(User).where(func.lower(User.email) == who)))
        else:
            users = list(await db.scalars(select(User).where(func.lower(User.email).startswith(f"{who}@", autoescape=True))))
        if len(users) != 1:
            print(f"Found {len(users)} users for {who!r}; need exactly one. Use the full email.")
            sys.exit(1)
        user = users[0]
        now = datetime.now(timezone.utc)
        current = await premium_subscription(db, user.id)
        if current is not None:
            if current.current_period_end is None:
                print(f"{user.name} already has Premium with no end date. Nothing to do.")
                return
            current.current_period_end = max(current.current_period_end, now) + timedelta(days=days)
            until = current.current_period_end
            print(f"Extended {user.name}'s Premium by {days} days.")
        else:
            plan = await premium_plan(db)
            sub = Subscription(
                user_id=user.id,
                plan=SubscriptionPlan.PREMIUM,
                status=SubscriptionStatus.ACTIVE,
                source=SubscriptionSource.MANUAL,
                amount=pass_price(plan, "yearly" if days >= 365 else "monthly"),
                currency="INR",
                current_period_end=now + timedelta(days=days),
                note="Granted by grant_premium script (test/complimentary)",
            )
            db.add(sub)
            until = sub.current_period_end
            print(f"Gave {user.name} Premium Career for {days} days.")
        await db.commit()
        print(f"Premium until {until:%d %b %Y}. Role: {user.role.value}.")


if __name__ == "__main__":
    asyncio.run(main())
