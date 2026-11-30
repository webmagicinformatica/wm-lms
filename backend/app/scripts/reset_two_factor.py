"""Switches two-step sign-in off for one admin or instructor account (P6-07).

The way back in when nobody can reset it from Admin -> Users: the only admin
lost their phone and backup codes, every admin did, or JWT_SECRET_KEY was
rotated (which makes every stored authenticator secret unreadable).

Usage (Actions -> Run a course setup script -> reset_two_factor, "args" = email):
    python -m app.scripts.reset_two_factor <full email>

- Needs the full email and matches it exactly (case-insensitive).
- Clears the authenticator, backup codes and wrong-code lock. Existing
  sessions that passed the second step stop working once the account sets
  two-step sign-in up again; the next sign-in needs only the password.
- Admins see the banner asking them to set it up again straight away.
- Prints and logs who was reset; nothing else changes.
"""

import asyncio
import logging
import sys

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.user import User
from app.services.mailer import _send_triggered_email
from app.services.two_factor import clear_two_factor, two_factor_reset_context

logger = logging.getLogger("app.scripts.reset_two_factor")


async def main() -> None:
    if len(sys.argv) < 2 or "@" not in sys.argv[1]:
        print("Give the account's full email: reset_two_factor <email>")
        sys.exit(1)
    email = sys.argv[1].strip().lower()
    async with AsyncSessionLocal() as db:
        user = await db.scalar(select(User).where(func.lower(User.email) == email))
        if user is None:
            print(f"No account with the email {email!r}.")
            sys.exit(1)
        if user.totp_enabled_at is None and user.totp_pending_secret is None:
            print(f"Two-step sign-in is already off for {user.email} ({user.role.value}). Nothing to do.")
            return
        clear_two_factor(user)
        await db.commit()
    # Awaited (not fire-and-forget) so it is sent before the script exits.
    await _send_triggered_email("two_step_reset", user.email, two_factor_reset_context(user, None), None)
    logging.basicConfig(level=logging.INFO)
    logger.warning("reset_two_factor script: two-step sign-in reset for user %s (%s)", user.id, user.email)
    print(
        f"Two-step sign-in is now off for {user.email} ({user.role.value}). "
        "They can sign in with their password and should set it up again in Security."
    )


if __name__ == "__main__":
    asyncio.run(main())
