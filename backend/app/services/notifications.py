"""Web Push notifications (and the email fallback for the come-back reminder).

- Keys: the server signs pushes with a VAPID key pair generated on first use
  and stored in NotificationSettings, so nothing needs configuring.
- Sending: pywebpush is synchronous, so each push runs in a worker thread, in
  small concurrent batches. Subscriptions the push service reports as gone
  (404/410) are deleted; one that keeps failing is dropped after 5 tries.
- Triggers: a course's first publish (announce_new_course, once per course),
  the daily come-back reminder (run_inactivity_reminders), an admin broadcast
  and an admin test send.
"""

import asyncio
import base64
import json
import logging
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse
from uuid import UUID

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from py_vapid import Vapid02
from pywebpush import WebPushException, webpush
from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.access import owned_enrollment_clauses
from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus
from app.models.course_waitlist import CourseWaitlistEntry
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.notifications import (
    NotificationDelivery,
    NotificationKind,
    NotificationLog,
    NotificationSettings,
    PushSubscription,
)
from app.models.user import Role, User
from app.services.error_log import record_error
from app.services.mailer import trigger_email

logger = logging.getLogger(__name__)

BATCH_SIZE = 20
MAX_FAILURES = 5
PUSH_TTL_SECONDS = 4 * 24 * 3600
ACTIVITY_TOUCH_INTERVAL = timedelta(hours=1)
# Reminders are at most weekly, whatever the inactivity threshold is.
REMINDER_SPACING = timedelta(days=7)
# The daily reminder run happens on the first check after this UTC hour
# (04:00 UTC = 09:30 IST), so reminders don't arrive at night.
REMINDER_RUN_HOUR_UTC = 4
# Reminders go out in hourly batches (P6-15) from 04:00 to 15:59 UTC
# (09:30-21:29 IST) until everyone due has had theirs.
REMINDER_LAST_HOUR_UTC = 15
REMINDER_BATCH_GAP = timedelta(minutes=50)

_background_tasks: set[asyncio.Task] = set()


def fire_and_forget(coro) -> None:
    task = asyncio.create_task(coro)
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def render(text: str, context: dict[str, str]) -> str:
    for key, value in context.items():
        text = text.replace("{{" + key + "}}", value).replace("{{ " + key + " }}", value)
    return text


def site_url(path: str = "/") -> str:
    return get_settings().frontend_base_url.rstrip("/") + path


# --- settings & keys ---------------------------------------------------------------


async def get_notification_settings(db: AsyncSession) -> NotificationSettings:
    settings = await db.scalar(select(NotificationSettings).limit(1))
    if settings is None:
        settings = NotificationSettings()
        db.add(settings)
    if not settings.vapid_private_key or not settings.vapid_public_key:
        key = ec.generate_private_key(ec.SECP256R1())
        settings.vapid_private_key = key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        ).decode()
        settings.vapid_public_key = _b64url(
            key.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
        )
    if settings in db.new or db.is_modified(settings):
        await db.commit()
        await db.refresh(settings)
    return settings


# --- sending -----------------------------------------------------------------------


def _vapid_contact() -> str:
    """Push services want a contact: the site's https address (production),
    else a mailto on the site's host (local development)."""
    base = site_url("/")
    if base.startswith("https://"):
        return base.rstrip("/")
    host = urlparse(base).hostname or "localhost"
    return f"mailto:push@{host if '.' in host else host + '.local'}"


def _send_one(sub: dict, payload: str, vapid: Vapid02) -> str:
    try:
        webpush(
            subscription_info=sub,
            data=payload,
            vapid_private_key=vapid,
            vapid_claims={"sub": _vapid_contact()},
            ttl=PUSH_TTL_SECONDS,
            timeout=10,
        )
        return "ok"
    except WebPushException as exc:
        status_code = getattr(exc.response, "status_code", None)
        if status_code in (404, 410):
            return "gone"
        logger.warning("push failed (%s): %s", status_code, exc)
        return "error"
    except Exception as exc:  # network errors etc.
        logger.warning("push failed: %s", exc)
        return "error"


async def send_push(
    db: AsyncSession,
    subscriptions: list[PushSubscription],
    *,
    title: str,
    body: str,
    url: str,
    tag: str | None = None,
) -> tuple[int, int]:
    """Push one notification to each subscription. Returns (sent, failed)."""
    if not subscriptions:
        return 0, 0
    settings = await get_notification_settings(db)
    vapid = Vapid02.from_pem(settings.vapid_private_key.encode())
    payload = json.dumps({"title": title, "body": body, "url": url, "tag": tag})

    sent = failed = 0
    now = datetime.now(timezone.utc)
    for start in range(0, len(subscriptions), BATCH_SIZE):
        batch = subscriptions[start : start + BATCH_SIZE]
        results = await asyncio.gather(
            *(
                asyncio.to_thread(
                    _send_one,
                    {"endpoint": s.endpoint, "keys": {"p256dh": s.p256dh, "auth": s.auth}},
                    payload,
                    vapid,
                )
                for s in batch
            )
        )
        for sub, result in zip(batch, results):
            if result == "ok":
                sent += 1
                sub.last_success_at = now
                sub.failure_count = 0
            else:
                failed += 1
                sub.failure_count = (sub.failure_count or 0) + 1
                if result == "gone" or sub.failure_count >= MAX_FAILURES:
                    await db.delete(sub)
    await db.commit()
    return sent, failed


async def _log(db: AsyncSession, kind: NotificationKind, title: str, body: str, url: str | None, sent: int,
               failed: int, emails: int = 0, created_by_id: UUID | None = None) -> NotificationLog:
    entry = NotificationLog(
        kind=kind, title=title, body=body, url=url, push_sent=sent, push_failed=failed,
        emails_queued=emails, created_by_id=created_by_id,
    )
    db.add(entry)
    await db.commit()
    return entry


# --- activity ------------------------------------------------------------------------


async def touch_activity(db: AsyncSession, user: User | None) -> None:
    """Record that a student opened a lesson/lab/quiz (at most hourly). Any
    learning resets their come-back reminder count."""
    if user is None:
        return
    now = datetime.now(timezone.utc)
    # Back after a come-back reminder: mark those reminders as worked.
    if user.last_inactivity_reminder_at is not None and (
        user.last_active_at is None or user.last_active_at < user.last_inactivity_reminder_at
    ):
        await db.execute(
            update(NotificationDelivery)
            .where(NotificationDelivery.user_id == user.id, NotificationDelivery.returned_at.is_(None))
            .values(returned_at=now)
        )
        if user.last_active_at is not None and now - user.last_active_at < ACTIVITY_TOUCH_INTERVAL:
            await db.commit()
            return
    if user.last_active_at is not None and now - user.last_active_at < ACTIVITY_TOUCH_INTERVAL:
        return
    await db.execute(
        update(User).where(User.id == user.id).values(last_active_at=now, inactivity_reminders_sent=0)
    )
    await db.commit()


async def _subscriptions_opted_in(db: AsyncSession, preference) -> list[PushSubscription]:
    """Every push subscription except those belonging to a user who turned
    `preference` (a User.notify_* column) off. Anonymous (visitor)
    subscriptions have no preferences and always receive."""
    query = (
        select(PushSubscription)
        .outerjoin(User, User.id == PushSubscription.user_id)
        .where(or_(PushSubscription.user_id.is_(None), preference.is_(True)))
    )
    return list((await db.scalars(query)).all())


# --- triggers --------------------------------------------------------------------------


def maybe_announce_new_course(course: Course) -> None:
    """Call after saving a course: announces it on its first publish only."""
    if course.status == CourseStatus.PUBLISHED and course.new_course_notified_at is None:
        fire_and_forget(announce_new_course(course.id))


async def announce_new_course(course_id: UUID) -> None:
    async with AsyncSessionLocal() as db:
        try:
            course = await db.get(Course, course_id)
            if course is None or course.status != CourseStatus.PUBLISHED or course.new_course_notified_at:
                return
            # Mark first, so a second save while sending can't announce twice.
            course.new_course_notified_at = datetime.now(timezone.utc)
            await db.commit()

            url = site_url(f"/courses/{course.slug}")
            context = {"course_title": course.title}

            # Everyone who pressed "Notify me" on it gets an email.
            waitlist = (
                await db.scalars(select(CourseWaitlistEntry).where(CourseWaitlistEntry.course_id == course.id))
            ).all()
            for entry in waitlist:
                trigger_email(
                    "course_launched_waitlist",
                    entry.email,
                    {"user_name": entry.name or "there", "course_title": course.title, "course_url": url},
                )

            # Learners who already have it (a career path bought while it was coming soon).
            owners = (
                await db.execute(
                    select(User.name, User.email)
                    .join(Enrollment, Enrollment.user_id == User.id)
                    .where(Enrollment.course_id == course.id, *owned_enrollment_clauses())
                )
            ).all()
            told = {entry.email.lower() for entry in waitlist}
            owners = [(name, email) for name, email in owners if email and email.lower() not in told]
            for name, email in owners:
                trigger_email(
                    "owned_course_opened",
                    email,
                    {"user_name": name or "there", "course_title": course.title, "course_url": url},
                )

            settings = await get_notification_settings(db)
            sent = failed = 0
            title = render(settings.new_course_title, context)
            body = render(settings.new_course_body, context)
            if settings.new_course_enabled:
                subs = await _subscriptions_opted_in(db, User.notify_new_courses_push)
                sent, failed = await send_push(db, subs, title=title, body=body, url=url, tag=f"course-{course.id}")
            await _log(db, NotificationKind.NEW_COURSE, title, body, url, sent, failed, emails=len(waitlist) + len(owners))
        except Exception as exc:
            logger.exception("new course announcement failed")
            await record_error(exc, source="notifications", method="announce_new_course", path=str(course_id))


def latest_published_enrollment_at():
    """When the student last enrolled in a published course (correlated to
    User): the starting point for someone who enrolled but never opened a
    lesson."""
    return (
        select(func.max(Enrollment.enrolled_at))
        .join(Course, Course.id == Enrollment.course_id)
        .where(
            Enrollment.user_id == User.id,
            Enrollment.status == EnrollmentStatus.ACTIVE,
            Course.status == CourseStatus.PUBLISHED,
        )
        .correlate(User)
        .scalar_subquery()
    )


def away_filters(settings: NotificationSettings, now: datetime) -> list:
    """Students enrolled in a published course who haven't opened a lesson
    for `inactivity_days`, counting from their last lesson, or from when they
    enrolled if they never started."""
    cutoff = now - timedelta(days=max(settings.inactivity_days, 1))
    enrolled_at = latest_published_enrollment_at()
    return [
        User.role == Role.STUDENT,
        enrolled_at.is_not(None),
        func.coalesce(User.last_active_at, enrolled_at) < cutoff,
    ]


async def reminder_email_budget(db: AsyncSession, now: datetime) -> int:
    """How many come-back reminder emails may still go out this hour: the
    configured hourly limit minus those attempted in the last 60 minutes."""
    from app.models.email import EmailLog

    recent = await db.scalar(
        select(func.count(EmailLog.id)).where(
            EmailLog.trigger_key == "inactivity_reminder", EmailLog.created_at >= now - timedelta(hours=1)
        )
    )
    return max(0, get_settings().bulk_emails_per_hour - int(recent or 0))


def due_for_reminder_filters(settings: NotificationSettings, now: datetime) -> list:
    """away_filters + not yet at the reminder limit + a week since the last one."""
    return [
        *away_filters(settings, now),
        User.inactivity_reminders_sent < settings.inactivity_max_reminders,
        or_(
            User.last_inactivity_reminder_at.is_(None),
            User.last_inactivity_reminder_at <= now - REMINDER_SPACING,
        ),
    ]


async def run_inactivity_reminders(force: bool = False) -> NotificationLog | None:
    """Remind students who haven't opened a lesson for `inactivity_days`:
    by push where they allowed it, otherwise by email (if enabled). At most
    once a week and `inactivity_max_reminders` times until they come back."""
    async with AsyncSessionLocal() as db:
        settings = await get_notification_settings(db)
        now = datetime.now(timezone.utc)
        if not force:
            if not settings.inactivity_enabled or not (REMINDER_RUN_HOUR_UTC <= now.hour <= REMINDER_LAST_HOUR_UTC):
                return None
            last = settings.inactivity_last_run_at
            if last is not None and last > now - REMINDER_BATCH_GAP:
                return None
        settings.inactivity_last_run_at = now
        await db.commit()
        # Hourly email budget (P6-15): anyone who needs an email beyond it
        # stays due and is picked up by the next hourly batch.
        email_budget = await reminder_email_budget(db, now)

        users = (await db.scalars(select(User).where(*due_for_reminder_filters(settings, now)))).all()

        total_sent = total_failed = emails = reminded = 0
        delivery_ids: list[UUID] = []
        for user in users:
            # Email-only learner and this hour's email budget is used up: they
            # stay due for the next batch; skip the work (P6-15).
            if email_budget <= 0 and not user.notify_reminders_push:
                continue
            # The course to come back to: their most recent active enrollment
            # in a published course.
            course = await db.scalar(
                select(Course)
                .join(Enrollment, and_(Enrollment.course_id == Course.id, Enrollment.user_id == user.id))
                .where(Enrollment.status == EnrollmentStatus.ACTIVE, Course.status == CourseStatus.PUBLISHED)
                .order_by(Enrollment.enrolled_at.desc())
                .limit(1)
            )
            if course is None:
                continue
            course_url = site_url(f"/courses/{course.slug}")
            # The link goes through /r/<id> so a click is recorded, then on to the course.
            delivery = NotificationDelivery(
                user_id=user.id, course_id=course.id, kind=NotificationKind.INACTIVITY, channel="push",
                target_url=course_url, sent_at=now,
            )
            db.add(delivery)
            await db.flush()
            url = site_url(f"/r/{delivery.id}")
            context = {"course_title": course.title, "user_name": user.name.split(" ")[0] if user.name else "there"}
            title = render(settings.inactivity_title, context)
            body = render(settings.inactivity_body, context)

            sent = failed = 0
            if user.notify_reminders_push:
                subs = list(
                    (await db.scalars(select(PushSubscription).where(PushSubscription.user_id == user.id))).all()
                )
                sent, failed = await send_push(db, subs, title=title, body=body, url=url, tag="come-back")
            total_sent += sent
            total_failed += failed
            emailed = False
            if sent == 0 and settings.inactivity_email_fallback and user.notify_reminders_email and email_budget > 0:
                email_budget -= 1
                trigger_email(
                    "inactivity_reminder",
                    user.email,
                    {"user_name": context["user_name"], "course_title": course.title, "resume_url": url},
                )
                emails += 1
                emailed = True
                delivery.channel = "email"
            if sent or emailed:
                delivery_ids.append(delivery.id)
                reminded += 1
                await db.execute(
                    update(User)
                    .where(User.id == user.id)
                    .values(
                        inactivity_reminders_sent=User.inactivity_reminders_sent + 1,
                        last_inactivity_reminder_at=now,
                    )
                )
                await db.commit()
            else:
                await db.delete(delivery)
                await db.commit()

        if reminded == 0 and not force:
            return None
        entry = await _log(
            db,
            NotificationKind.INACTIVITY,
            "Come-back reminders",
            f"{reminded} student{'' if reminded == 1 else 's'} reminded "
            f"({reminded - emails} by push, {emails} by email).",
            None,
            total_sent,
            total_failed,
            emails=emails,
        )
        if delivery_ids:
            await db.execute(
                update(NotificationDelivery).where(NotificationDelivery.id.in_(delivery_ids)).values(log_id=entry.id)
            )
            await db.commit()
        return entry


async def broadcast(db: AsyncSession, *, title: str, body: str, url: str, admin_id: UUID) -> NotificationLog:
    subs = await _subscriptions_opted_in(db, User.notify_announcements_push)
    sent, failed = await send_push(db, subs, title=title, body=body, url=url, tag="announcement")
    return await _log(db, NotificationKind.BROADCAST, title, body, url, sent, failed, created_by_id=admin_id)


async def send_test(db: AsyncSession, admin: User, path: str = "/admin/notifications") -> NotificationLog:
    """Push a test to every browser `admin` subscribed (any signed-in user:
    students use it from My Profile > Notifications with path set)."""
    subs = list((await db.scalars(select(PushSubscription).where(PushSubscription.user_id == admin.id))).all())
    title = "Test notification"
    body = "Push notifications are working on this device."
    url = site_url(path)
    sent, failed = await send_push(db, subs, title=title, body=body, url=url, tag="test")
    return await _log(db, NotificationKind.TEST, title, body, url, sent, failed, created_by_id=admin.id)
