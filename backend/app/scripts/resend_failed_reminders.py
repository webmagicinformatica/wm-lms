"""Re-sends come-back reminder emails that failed (e.g. 29 Nov 2026, when ~530
went out at once and exhausted the DB connections).

For every recipient with a FAILED `inactivity_reminder` email on the given day
(India date, default today) and no SENT one since, it sends the same reminder
again, one at a time, using the reminder's original tracked link (/r/<id>) and
course. Prints a summary. Safe to run twice: recipients who got a SENT email
are skipped.

Usage: docker compose exec backend python -m app.scripts.resend_failed_reminders [YYYY-MM-DD]
"""

import asyncio
import sys
from datetime import date, datetime, time, timedelta

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course
from app.models.email import EmailLog, EmailLogStatus
from app.models.notifications import NotificationDelivery, NotificationKind
from app.models.user import User
from app.services.mailer import _send_triggered_email
from app.services.notifications import site_url
from app.services.site_visits import IST, today_ist

TRIGGER = "inactivity_reminder"


async def main() -> None:
    day = date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].strip() else today_ist()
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
        print(f"{day}: {len(failed)} failed, {len(failed & sent_since)} already re-sent, {len(todo)} to send")
        jobs = []
        for email in todo:
            user = await db.scalar(select(User).where(User.email == email))
            if user is None or not user.notify_reminders_email:
                continue
            delivery = await db.scalar(
                select(NotificationDelivery)
                .where(
                    NotificationDelivery.user_id == user.id,
                    NotificationDelivery.kind == NotificationKind.INACTIVITY,
                    NotificationDelivery.sent_at >= start,
                    NotificationDelivery.sent_at < end,
                )
                .order_by(NotificationDelivery.sent_at.desc())
                .limit(1)
            )
            course = await db.get(Course, delivery.course_id) if delivery and delivery.course_id else None
            if delivery is None or course is None:
                continue
            first = user.name.split(" ")[0] if user.name else "there"
            jobs.append((email, {"user_name": first, "course_title": course.title, "resume_url": site_url(f"/r/{delivery.id}")}))
    ok = 0
    for i, (email, context) in enumerate(jobs, 1):
        await _send_triggered_email(TRIGGER, email, context)  # one at a time
        ok += 1
        if i % 50 == 0:
            print(f"  {i}/{len(jobs)}")
    async with AsyncSessionLocal() as db:
        sent_now = len(
            set(
                await db.scalars(
                    select(EmailLog.recipient).where(
                        EmailLog.trigger_key == TRIGGER, EmailLog.status == EmailLogStatus.SENT, EmailLog.created_at >= start
                    )
                )
            )
            & set(todo)
        )
    print(f"attempted {ok}; now SENT for {sent_now} of {len(todo)} (see Settings > Email > Send logs)")


if __name__ == "__main__":
    asyncio.run(main())
