"""Puts come-back reminders that failed on a day back in the queue (P2-29, P6-15).

For every recipient with a FAILED `inactivity_reminder` email on the given day
(India date, default today) and no SENT one since, it undoes that reminder on
their account (one fewer counted, no "last reminded" date), so the hourly
reminder run sends them a fresh one within its hourly email budget
(BULK_EMAILS_PER_HOUR). Anyone who has come back to a course since isn't due
any more and gets nothing. Nothing is sent from here: on 30 Nov sending ~410
at once used up Azure's hourly email limit and blocked password resets.

Dry run unless --apply. Safe to run again.
Usage: docker compose exec backend python -m app.scripts.resend_failed_reminders [YYYY-MM-DD] [--apply]
"""

import asyncio
import sys
from datetime import date, datetime, time, timedelta

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.email import EmailLog, EmailLogStatus
from app.models.user import User
from app.services.site_visits import IST, today_ist

TRIGGER = "inactivity_reminder"


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    apply = "--apply" in sys.argv
    day = date.fromisoformat(args[0]) if args else today_ist()
    start = datetime.combine(day, time.min, tzinfo=IST)
    end = start + timedelta(days=1)
    async with AsyncSessionLocal() as db:
        failed = set(
            await db.scalars(
                select(EmailLog.recipient).where(
                    EmailLog.trigger_key == TRIGGER,
                    EmailLog.status == EmailLogStatus.FAILED,
                    EmailLog.created_at >= start,
                    EmailLog.created_at < end,
                )
            )
        )
        sent_since = set(
            await db.scalars(
                select(EmailLog.recipient).where(
                    EmailLog.trigger_key == TRIGGER, EmailLog.status == EmailLogStatus.SENT, EmailLog.created_at >= start
                )
            )
        )
        todo = sorted(failed - sent_since)
        requeued = 0
        for email in todo:
            user = await db.scalar(select(User).where(User.email == email))
            # Only undo the reminder from that day: a newer one (e.g. by push) stays.
            last = user.last_inactivity_reminder_at if user else None
            if user is None or not user.notify_reminders_email or last is None or not (start <= last < end):
                continue
            requeued += 1
            if apply:
                user.last_inactivity_reminder_at = None
                user.inactivity_reminders_sent = max(0, (user.inactivity_reminders_sent or 0) - 1)
        if apply:
            await db.commit()
    print(
        f"{day}: {len(failed)} failed, {len(failed & sent_since)} since sent, {len(todo)} still without one; "
        f"{requeued} {'put back in the queue' if apply else 'would be put back (dry run; add --apply)'}. "
        "The hourly reminder run sends them within its hourly email budget."
    )


if __name__ == "__main__":
    asyncio.run(main())
