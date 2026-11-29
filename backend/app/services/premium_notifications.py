"""Premium Career notifications (P2-23): what a member hears from us, and when.

What fires
  1. On purchase / grant (immediate): `premium_welcome` (receipt, what's
     included, three first steps) and a push; a learner who still had a live
     pass gets `premium_renewed` instead. Called from
     enrollment.fulfill_order (paid orders) and the admin grant/extend routes.
  2. First week (hourly run): day 1 `premium_nudge_setup` (setup not done),
     day 3 `premium_nudge_cv` (no CV saved), day 7 `premium_nudge_interview`
     (no finished mock interview), counted from the pass start. Each stays
     due for 3 days, so a send held back by the daily limit goes the next day.
  3. Value alerts:
     a. a job is published (job feed approval, admin publish): members it
        matches (skills match >= 80%, or a target-role fit with >= 50%) get a
        push, or `premium_job_match` by email if they have no push;
     b. `application_followup` once per application left at Applied for 7
        days (looked at for 7 more days, so old ones never flood in);
     c. a member finishes a course: push "add these skills to your CV".
  4. Pass expiry (hourly run): `premium_expiring` 7, 3 and 1 days before the
     end, `premium_expired` on the day it ends and 3 days later; nothing once
     they renew. 30-day buyers also see the 1-year price and saving.

Rules
  - Every send is a PremiumNotice row (unique per user, kind, ref, channel):
    nothing repeats.
  - At most one Premium email per learner per India day; when several are
    due the most important goes (expiry > welcome/renewed > value > tips)
    and the rest wait for a later day. The welcome/receipt always goes
    straight away.
  - Scheduled sends (the hourly run, and job alerts) wait out quiet hours,
    21:00-08:00 India time; a job alert found at night is queued for the
    morning (dropped after 3 days).
  - Preferences on User: premium_tips_email (nudges), premium_value_alerts
    (job matches, follow-ups, course skills), premium_expiry_reminders.
  - Never to admins; member-only messages need a live pass.
"""

import html
import logging
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import delete, exists, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import get_settings
from app.database import AsyncSessionLocal, engine
from app.models.career_profile import CareerProfile
from app.models.career_tools import JobAlertPref, JobApplication, JobApplyKit, MockInterview
from app.models.course import Course
from app.models.cv_profile import CvProfile
from app.models.email import EmailTrigger
from app.models.job import JobOpportunity, JobStatus
from app.models.notifications import PushSubscription
from app.models.order import Order, OrderStatus
from app.models.premium_notice import PremiumNotice
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionStatus
from app.models.user import Role, User
from app.services.error_log import record_error
from app.services.mailer import trigger_email
from app.services.premium import pass_price, premium_pass_clauses, premium_plan, premium_subscription
from app.services.site_visits import IST

logger = logging.getLogger(__name__)

QUIET_FROM_HOUR = 21  # IST, inclusive
QUIET_UNTIL_HOUR = 8  # IST, exclusive

# Lower number wins the day's one email.
PRIORITY = {
    "expiring": 1,
    "expired": 1,
    "welcome": 2,
    "renewed": 2,
    "job_match": 3,
    "application_followup": 3,
    "nudge_setup": 4,
    "nudge_cv": 4,
    "nudge_interview": 4,
}
TRIGGERS = {
    "welcome": "premium_welcome",
    "renewed": "premium_renewed",
    "nudge_setup": "premium_nudge_setup",
    "nudge_cv": "premium_nudge_cv",
    "nudge_interview": "premium_nudge_interview",
    "job_match": "premium_job_match",
    "application_followup": "application_followup",
    "expiring": "premium_expiring",
    "expired": "premium_expired",
}
EMAIL_KINDS = tuple(PRIORITY)

# (days after the pass starts, kind)
NUDGES = ((1, "nudge_setup"), (3, "nudge_cv"), (7, "nudge_interview"))
NUDGE_WINDOW = timedelta(days=3)
FOLLOWUP_AFTER = timedelta(days=7)
FOLLOWUP_WINDOW = timedelta(days=7)
QUEUE_MAX_AGE = timedelta(days=3)
EXPIRING_DAYS = (7, 3, 1)
EXPIRED_AGAIN_AFTER_DAYS = 3
JOB_MATCH_SCORE = 80
JOB_MATCH_FIT_SCORE = 50
RUN_LOCK_KEY = 0x50524D4E  # pg advisory lock for the hourly run ("PRMN")

DEFAULT_FEATURES = [
    "Job matches: roles picked for your skills and goals, with a weekly email of new ones",
    "CV builder and ATS check: a clean CV, checked against real job posts",
    "AI mock interviews: practice questions for your target role, scored with feedback",
    "Cover letters and an application tracker",
]


# --- small helpers -------------------------------------------------------------------


def site_url(path: str = "/") -> str:
    return get_settings().frontend_base_url.rstrip("/") + path


def is_quiet(now: datetime) -> bool:
    hour = now.astimezone(IST).hour
    return hour >= QUIET_FROM_HOUR or hour < QUIET_UNTIL_HOUR


def ist_day_start(now: datetime) -> datetime:
    return datetime.combine(now.astimezone(IST).date(), time.min, tzinfo=IST)


def india_date(value: datetime | date) -> str:
    d = value.astimezone(IST).date() if isinstance(value, datetime) else value
    return f"{d.day} {d.strftime('%b %Y')}"


def rupees(amount: Decimal | int | float) -> str:
    value = Decimal(str(amount))
    if value == value.to_integral_value():
        return f"₹{int(value):,}"
    return f"₹{value:,.2f}"


def period_label(days: int | None) -> str:
    if not days:
        return "no end date"
    if days >= 365 and days % 365 == 0:
        years = days // 365
        return "1 year" if years == 1 else f"{years} years"
    return "1 day" if days == 1 else f"{days} days"


def plain(text: str | None) -> str:
    """Free text (names, job titles from company feeds) for a template that is
    used in both the subject and the HTML body: drop angle brackets so it
    can't add markup, without turning '&' into '&amp;' in the subject."""
    return (text or "").replace("<", "").replace(">", "").strip()


def first_name(user: User) -> str:
    return plain(user.name).split(" ")[0] or "there"


def common_urls() -> dict[str, str]:
    return {
        "setup_url": site_url("/student/onboarding"),
        "cv_url": site_url("/student/cv"),
        "interview_url": site_url("/student/interviews"),
        "applications_url": site_url("/student/applications"),
        "dashboard_url": site_url("/student"),
        "renew_url": site_url("/premium?from=expiry-email"),
        "preferences_url": site_url("/student/profile?tab=notifications"),
    }


def features_list(plan) -> str:
    items = []
    for raw in list(getattr(plan, "features", None) or []) or DEFAULT_FEATURES:
        text = str(raw).strip()
        if not text or text.lower().endswith("(coming soon)"):
            continue
        title, sep, rest = text.partition(":")
        if sep and rest.strip():
            items.append(f"<li><strong>{html.escape(title.strip())}</strong>: {html.escape(rest.strip())}</li>")
        else:
            items.append(f"<li>{html.escape(text)}</li>")
    return "".join(items)


async def premium_on(db: AsyncSession) -> bool:
    """Scheduled and value messages stop while Premium is switched off site-wide."""
    from app.services.site_features import get_site_features

    return bool((await get_site_features(db)).premium_enabled)


async def enabled_triggers(db: AsyncSession) -> set[str]:
    return set(
        await db.scalars(
            select(EmailTrigger.key).where(EmailTrigger.key.in_(TRIGGERS.values()), EmailTrigger.is_enabled.is_(True))
        )
    )


async def emailed_today(db: AsyncSession, user_id: UUID, now: datetime) -> bool:
    """Has this learner had a Premium email today (India time)?"""
    return bool(
        await db.scalar(
            select(
                exists().where(
                    PremiumNotice.user_id == user_id,
                    PremiumNotice.channel == "email",
                    PremiumNotice.kind.in_(EMAIL_KINDS),
                    PremiumNotice.sent_at >= ist_day_start(now),
                )
            )
        )
    )


async def already_sent(db: AsyncSession, user_id: UUID, kind: str, ref: str) -> bool:
    """Any ledger row (sent or queued, any channel) for this message."""
    return bool(
        await db.scalar(
            select(exists().where(PremiumNotice.user_id == user_id, PremiumNotice.kind == kind, PremiumNotice.ref == ref))
        )
    )


async def claim(
    db: AsyncSession, user_id: UUID, kind: str, ref: str, channel: str, sent_at: datetime | None
) -> bool:
    """Writes the ledger row first; False if it already existed (another run
    or request got there first), so the caller must not send."""
    row_id = await db.scalar(
        insert(PremiumNotice)
        .values(user_id=user_id, kind=kind, ref=ref, channel=channel, sent_at=sent_at, created_at=datetime.now(timezone.utc))
        .on_conflict_do_nothing(constraint="uq_premium_notice")
        .returning(PremiumNotice.id)
    )
    await db.commit()
    return row_id is not None


async def user_push_subscriptions(db: AsyncSession, user_id: UUID) -> list[PushSubscription]:
    return list(await db.scalars(select(PushSubscription).where(PushSubscription.user_id == user_id)))


async def push_to_user(db: AsyncSession, user_id: UUID, *, title: str, body: str, url: str, tag: str) -> int:
    """Pushes to every browser the learner subscribed; returns how many got it."""
    from app.services.notifications import send_push

    subs = await user_push_subscriptions(db, user_id)
    if not subs:
        return 0
    sent, _ = await send_push(db, subs, title=title, body=body, url=url, tag=tag)
    return sent


def _fire_and_forget(coro) -> None:
    from app.services.notifications import fire_and_forget

    fire_and_forget(coro)


# --- 1. on purchase / grant ------------------------------------------------------------


async def send_receipt(
    db: AsyncSession,
    user: User,
    sub: Subscription,
    *,
    renewed: bool,
    ref: str,
    days: int | None,
    amount_paid: str,
    order_ref: str,
) -> bool:
    """premium_welcome or premium_renewed, straight away, plus a push.
    Returns False when nothing was emailed (admin, or the trigger is off),
    so a paid order can fall back to the generic purchase_confirmation."""
    if user.role == Role.ADMIN:
        return False
    kind = "renewed" if renewed else "welcome"
    valid_until = india_date(sub.current_period_end) if sub.current_period_end else "no end date"
    if renewed:
        title, body, url = (
            "Premium Career extended",
            f"Thank you. Your pass now runs until {valid_until}.",
            site_url("/student"),
        )
    else:
        title, body, url = (
            "Welcome to Premium Career",
            "Your pass is active. Start with the 3-minute setup so everything fits you.",
            site_url("/student/onboarding"),
        )
    _fire_and_forget(_receipt_push(user.id, kind, ref, title, body, url))

    key = TRIGGERS[kind]
    if key not in await enabled_triggers(db):
        return False
    if not await claim(db, user.id, kind, ref, "email", datetime.now(timezone.utc)):
        return True  # already sent for this order/grant
    plan = await premium_plan(db)
    context = {
        **common_urls(),
        "user_name": first_name(user),
        "plan_period": period_label(days),
        "amount_paid": amount_paid,
        "valid_until": valid_until,
        "order_ref": order_ref,
        "features_list": features_list(plan),
    }
    trigger_email(key, user.email, context)
    return True


async def _receipt_push(user_id: UUID, kind: str, ref: str, title: str, body: str, url: str) -> None:
    async with AsyncSessionLocal() as db:
        try:
            if not await user_push_subscriptions(db, user_id):
                return
            if not await claim(db, user_id, kind, ref, "push", None):
                return
            sent = await push_to_user(db, user_id, title=title, body=body, url=url, tag=f"premium-{kind}")
            row = await db.scalar(
                select(PremiumNotice).where(
                    PremiumNotice.user_id == user_id,
                    PremiumNotice.kind == kind,
                    PremiumNotice.ref == ref,
                    PremiumNotice.channel == "push",
                )
            )
            if row is not None:
                if sent:
                    row.sent_at = datetime.now(timezone.utc)
                else:
                    await db.delete(row)
                await db.commit()
        except Exception as exc:
            logger.exception("premium receipt push failed")
            await record_error(exc, source="premium_notifications", method="receipt_push", path=str(user_id))


async def on_premium_purchase(db: AsyncSession, order: Order, sub: Subscription, *, renewed: bool) -> bool:
    """From fulfill_order for a paid Premium pass. True when the Premium
    receipt went (so the generic purchase confirmation isn't needed)."""
    user = await db.get(User, order.user_id)
    if user is None:
        return False
    try:
        return await send_receipt(
            db,
            user,
            sub,
            renewed=renewed,
            ref=f"order:{order.id}",
            days=order.premium_days,
            amount_paid=rupees(order.amount) if order.currency == "INR" else f"{order.currency} {order.amount}",
            order_ref=f"Order {order.id}",
        )
    except Exception as exc:  # a notification must never fail a payment
        logger.exception("premium purchase notification failed")
        await record_error(exc, source="premium_notifications", method="purchase", path=str(order.id))
        return False


async def on_premium_granted(db: AsyncSession, user: User, sub: Subscription, *, renewed: bool, days: int | None, stamp: str) -> None:
    """From the admin grant / extend routes: same emails, 'granted' wording."""
    try:
        await send_receipt(
            db,
            user,
            sub,
            renewed=renewed,
            ref=f"grant:{sub.id}:{stamp}",
            days=days,
            amount_paid="Nil (granted by the WebMagic team)",
            order_ref="Granted by the WebMagic team",
        )
    except Exception as exc:
        logger.exception("premium grant notification failed")
        await record_error(exc, source="premium_notifications", method="grant", path=str(user.id))


# --- Getting started checklist (dashboard) ------------------------------------------


async def getting_started(db: AsyncSession, user: User) -> list[dict]:
    """The five first steps, from real data."""
    uid = user.id
    career = await db.scalar(select(CareerProfile.completed_at).where(CareerProfile.user_id == uid))
    has_cv = await db.scalar(select(exists().where(CvProfile.user_id == uid)))
    has_ats = await db.scalar(select(exists().where(JobApplyKit.user_id == uid, JobApplyKit.ats_at.is_not(None))))
    has_interview = await db.scalar(
        select(exists().where(MockInterview.user_id == uid, MockInterview.status == "completed"))
    )
    has_application = await db.scalar(
        select(exists().where(JobApplication.user_id == uid, JobApplication.status != "SAVED"))
    )
    return [
        {"key": "setup", "label": "Finish your setup", "hint": "Your target role, experience and locations", "href": "/student/onboarding", "done": career is not None},
        {"key": "cv", "label": "Upload your CV", "hint": "We read it into the CV builder", "href": "/student/cv", "done": bool(has_cv)},
        {"key": "ats", "label": "Run your first ATS check", "hint": "Check your CV against a job you like", "href": "/student/career", "done": bool(has_ats)},
        {"key": "interview", "label": "Finish a mock interview", "hint": "About 15 minutes, scored with feedback", "href": "/student/interviews", "done": bool(has_interview)},
        {"key": "application", "label": "Track your first application", "hint": "Mark a job as Applied in your tracker", "href": "/student/applications", "done": bool(has_application)},
    ]


# --- 3a. job published -----------------------------------------------------------------


async def _job_match_score(db: AsyncSession, user_id: UUID, job: JobOpportunity) -> int | None:
    """The member's skills match for this job when it qualifies for an
    instant alert, else None."""
    from app.services.career_profile import get_career_profile, preference_fit
    from app.services.skills import match_job, user_skills

    m = match_job(job, await user_skills(db, user_id))
    if m.score >= JOB_MATCH_SCORE:
        return m.score
    profile = await get_career_profile(db, user_id)
    fits = preference_fit(
        profile.answers if profile else None, job.title, job.location, job.work_mode.value if job.work_mode else None
    )
    if fits and m.score >= JOB_MATCH_FIT_SCORE:
        return m.score
    return None


def _job_context(user: User, job: JobOpportunity, score: int) -> dict[str, str]:
    return {
        **common_urls(),
        "user_name": first_name(user),
        "job_title": plain(job.title),
        "company_name": plain(job.company_name),
        "job_location": plain(job.location) or (job.work_mode.value.title() if job.work_mode else "India"),
        "match_score": str(score),
        "job_url": site_url(f"/jobs/{job.slug}"),
    }


async def _deliver_job_match(
    db: AsyncSession, user: User, job: JobOpportunity, score: int, now: datetime, *, enabled: set[str]
) -> str:
    """Push if they can get one, else the email (or queue it). Returns what
    happened: push / email / queued / none."""
    ref = str(job.id)
    if await user_push_subscriptions(db, user.id):
        if not await claim(db, user.id, "job_match", ref, "push", None):
            return "none"
        sent = await push_to_user(
            db,
            user.id,
            title=f"New job for you: {job.title}"[:120],
            body=f"{job.company_name} · {score}% match. See how ready you are and apply.",
            url=site_url(f"/jobs/{job.slug}"),
            tag=f"job-{job.id}",
        )
        row = await db.scalar(
            select(PremiumNotice).where(
                PremiumNotice.user_id == user.id,
                PremiumNotice.kind == "job_match",
                PremiumNotice.ref == ref,
                PremiumNotice.channel == "push",
            )
        )
        if sent:
            row.sent_at = now
            await db.commit()
            return "push"
        # Every browser failed: fall back to email below.
        await db.delete(row)
        await db.commit()
    if TRIGGERS["job_match"] not in enabled:
        return "none"
    if await emailed_today(db, user.id, now):
        return "queued" if await claim(db, user.id, "job_match", ref, "email", None) else "none"
    if not await claim(db, user.id, "job_match", ref, "email", now):
        return "none"
    trigger_email(TRIGGERS["job_match"], user.email, _job_context(user, job, score))
    return "email"


async def _members(db: AsyncSession, *conditions) -> list[tuple[User, Subscription]]:
    """Learners (no admins) with a live pass, and that pass (the latest-ending)."""
    rows = (
        await db.execute(
            select(User, Subscription)
            .join(Subscription, Subscription.user_id == User.id)
            .where(*premium_pass_clauses(), User.role != Role.ADMIN, *conditions)
            .order_by(User.id, Subscription.current_period_end.desc().nulls_first())
        )
    ).all()
    seen: dict[UUID, tuple[User, Subscription]] = {}
    for user, sub in rows:
        seen.setdefault(user.id, (user, sub))
    return list(seen.values())


async def notify_job_published(job_id: UUID) -> dict[str, int]:
    """Run after a job goes live (BackgroundTasks / fire-and-forget)."""
    counts = {"push": 0, "email": 0, "queued": 0}
    async with AsyncSessionLocal() as db:
        try:
            job = await db.get(JobOpportunity, job_id, options=(selectinload(JobOpportunity.tags),))
            if job is None or job.status != JobStatus.PUBLISHED or not await premium_on(db):
                return counts
            now = datetime.now(timezone.utc)
            enabled = await enabled_triggers(db)
            alerts_off = set(await db.scalars(select(JobAlertPref.user_id).where(JobAlertPref.enabled.is_(False))))
            for user, _sub in await _members(db, User.premium_value_alerts.is_(True)):
                if user.id in alerts_off or await already_sent(db, user.id, "job_match", str(job.id)):
                    continue
                score = await _job_match_score(db, user.id, job)
                if score is None:
                    continue
                if is_quiet(now):
                    # Held for the morning run, on the channel they can get.
                    channel = "push" if await user_push_subscriptions(db, user.id) else "email"
                    if channel == "email" and TRIGGERS["job_match"] not in enabled:
                        continue
                    if await claim(db, user.id, "job_match", str(job.id), channel, None):
                        counts["queued"] += 1
                    continue
                result = await _deliver_job_match(db, user, job, score, now, enabled=enabled)
                if result in counts:
                    counts[result] += 1
        except Exception as exc:
            logger.exception("job match alerts failed")
            await record_error(exc, source="premium_notifications", method="job_published", path=str(job_id))
    return counts


# --- 3c. course finished ----------------------------------------------------------------


async def notify_course_completed(user_id: UUID, course_id: UUID) -> bool:
    """A member just finished a course: push 'add these skills to your CV'.
    Sent at once (they're on the site right now), once per course."""
    from app.services.certificate import is_course_complete
    from app.services.skills import course_skill_names

    async with AsyncSessionLocal() as db:
        try:
            user = await db.get(User, user_id)
            if user is None or user.role == Role.ADMIN or not user.premium_value_alerts:
                return False
            if not await premium_on(db):
                return False
            if await premium_subscription(db, user_id) is None:
                return False
            if await already_sent(db, user_id, "course_skills", str(course_id)):
                return False
            if not await is_course_complete(db, user_id, course_id):
                return False
            if not await user_push_subscriptions(db, user_id):
                return False
            course = await db.get(Course, course_id, options=(selectinload(Course.tags), selectinload(Course.tools)))
            if course is None or not await claim(db, user_id, "course_skills", str(course_id), "push", None):
                return False
            skills = course_skill_names(course)[:4]
            body = (
                f"Add {', '.join(skills)} to your CV so job matches and ATS checks count them."
                if skills
                else "Add what you learned to your CV so job matches and ATS checks count it."
            )
            sent = await push_to_user(
                db,
                user_id,
                title=f"You finished {course.title}"[:120],
                body=body[:300],
                url=site_url("/student/cv"),
                tag=f"course-done-{course_id}",
            )
            row = await db.scalar(
                select(PremiumNotice).where(
                    PremiumNotice.user_id == user_id,
                    PremiumNotice.kind == "course_skills",
                    PremiumNotice.ref == str(course_id),
                )
            )
            if sent:
                row.sent_at = datetime.now(timezone.utc)
            else:
                await db.delete(row)
            await db.commit()
            return bool(sent)
        except Exception as exc:
            logger.exception("course completed push failed")
            await record_error(exc, source="premium_notifications", method="course_completed", path=str(course_id))
            return False


def course_progress_saved(user_id: UUID, course_id: UUID | None) -> None:
    """Hook for the lesson-progress route (fire-and-forget)."""
    if course_id is not None:
        _fire_and_forget(notify_course_completed(user_id, course_id))


# --- 2, 3b, 4: the hourly run ---------------------------------------------------------


@dataclass
class Candidate:
    kind: str
    ref: str
    context: dict[str, str]
    # Set for a queued job alert: that ledger row is marked sent instead.
    queued_row_id: UUID | None = None
    order: int = 0

    @property
    def priority(self) -> int:
        return PRIORITY[self.kind]


@dataclass
class RunReport:
    emails: list[tuple[str, str]] = field(default_factory=list)  # (user email, trigger key)
    pushes: int = 0
    rolled: int = 0
    skipped_quiet: bool = False


async def _was_monthly(db: AsyncSession, user_id: UUID, sub: Subscription) -> bool:
    """Bought (or was given) a 30-day pass last time, rather than a year."""
    days = await db.scalar(
        select(Order.premium_days)
        .where(Order.user_id == user_id, Order.status == OrderStatus.PAID, Order.premium_days.is_not(None))
        .order_by(func.coalesce(Order.paid_at, Order.created_at).desc())
        .limit(1)
    )
    if days is not None:
        return days < 365
    if sub.current_period_end is None:
        return False
    return (sub.current_period_end - sub.created_at) < timedelta(days=200)


async def _price_context(db: AsyncSession, monthly_holder: bool) -> dict[str, str]:
    plan = await premium_plan(db)
    monthly, yearly = pass_price(plan, "monthly"), pass_price(plan, "yearly")
    saving = monthly * 12 - yearly
    offer = ""
    if monthly_holder and saving > 0:
        offer = (
            f"<p>Planning a longer job search? The 1-year pass is <strong>{rupees(yearly)}</strong>, "
            f"which saves you {rupees(saving)} compared with twelve 30-day passes.</p>"
        )
    return {
        "monthly_price": rupees(monthly),
        "yearly_price": rupees(yearly),
        "yearly_saving": rupees(max(saving, Decimal(0))),
        "yearly_offer": offer,
    }


async def _expiry_candidates(db: AsyncSession, now: datetime) -> dict[UUID, tuple[User, list[Candidate]]]:
    out: dict[UUID, tuple[User, list[Candidate]]] = {}
    today = now.astimezone(IST).date()

    # Still live, ending within the week, and no other live pass that runs
    # longer (open-ended or ending later): that learner has already renewed.
    horizon = now + timedelta(days=EXPIRING_DAYS[0] + 1)
    covered_later = select(Subscription.user_id).where(
        *premium_pass_clauses(),
        (Subscription.current_period_end.is_(None)) | (Subscription.current_period_end > horizon),
    )
    for user, sub in await _members(
        db,
        User.premium_expiry_reminders.is_(True),
        Subscription.current_period_end.is_not(None),
        Subscription.current_period_end <= horizon,
        User.id.not_in(covered_later),
    ):
        end = sub.current_period_end
        days_left = (end.astimezone(IST).date() - today).days
        stage = next((d for d in sorted(EXPIRING_DAYS) if days_left <= d), None)
        if stage is None:
            continue
        ref = f"{stage}d:{end.astimezone(IST).date().isoformat()}"
        context = {
            **common_urls(),
            **await _price_context(db, await _was_monthly(db, user.id, sub)),
            "user_name": first_name(user),
            "days_left_text": (
                "less than a day" if days_left <= 0 else "1 day" if days_left == 1 else f"{days_left} days"
            ),
            "end_date": india_date(end),
        }
        out.setdefault(user.id, (user, []))[1].append(Candidate("expiring", ref, context))

    # Ended in the last week, never cancelled, and no live pass since.
    live = select(Subscription.user_id).where(*premium_pass_clauses())
    rows = (
        await db.execute(
            select(User, Subscription)
            .join(Subscription, Subscription.user_id == User.id)
            .where(
                Subscription.plan == SubscriptionPlan.PREMIUM,
                Subscription.status == SubscriptionStatus.ACTIVE,
                Subscription.current_period_end.is_not(None),
                Subscription.current_period_end <= now,
                Subscription.current_period_end > now - timedelta(days=EXPIRED_AGAIN_AFTER_DAYS + 4),
                User.role != Role.ADMIN,
                User.premium_expiry_reminders.is_(True),
                User.id.not_in(live),
            )
            .order_by(User.id, Subscription.current_period_end.desc())
        )
    ).all()
    seen: set[UUID] = set()
    for user, sub in rows:
        if user.id in seen:
            continue
        seen.add(user.id)
        end_day = sub.current_period_end.astimezone(IST).date()
        since = (today - end_day).days
        stage = "0d" if since < EXPIRED_AGAIN_AFTER_DAYS else f"{EXPIRED_AGAIN_AFTER_DAYS}d"
        context = {
            **common_urls(),
            **await _price_context(db, await _was_monthly(db, user.id, sub)),
            "user_name": first_name(user),
            "end_date": india_date(sub.current_period_end),
        }
        out.setdefault(user.id, (user, []))[1].append(Candidate("expired", f"{stage}:{end_day.isoformat()}", context))
    return out


async def _nudge_candidates(db: AsyncSession, now: datetime, out: dict) -> None:
    oldest = now - timedelta(days=NUDGES[-1][0]) - NUDGE_WINDOW
    for user, sub in await _members(db, User.premium_tips_email.is_(True), Subscription.created_at > oldest):
        age = now - sub.created_at
        for days, kind in NUDGES:
            if not (timedelta(days=days) <= age < timedelta(days=days) + NUDGE_WINDOW):
                continue
            if kind == "nudge_setup":
                done = await db.scalar(
                    select(exists().where(CareerProfile.user_id == user.id, CareerProfile.completed_at.is_not(None)))
                )
            elif kind == "nudge_cv":
                done = await db.scalar(select(exists().where(CvProfile.user_id == user.id)))
            else:
                done = await db.scalar(
                    select(exists().where(MockInterview.user_id == user.id, MockInterview.status == "completed"))
                )
            if done:
                continue
            context = {**common_urls(), "user_name": first_name(user)}
            out.setdefault(user.id, (user, []))[1].append(Candidate(kind, str(sub.id), context, order=days))


async def _followup_candidates(db: AsyncSession, now: datetime, out: dict) -> None:
    members = {u.id: u for u, _ in await _members(db, User.premium_value_alerts.is_(True))}
    if not members:
        return
    rows = (
        await db.execute(
            select(JobApplication, JobOpportunity)
            .join(JobOpportunity, JobOpportunity.id == JobApplication.job_id)
            .where(
                JobApplication.user_id.in_(list(members)),
                JobApplication.status == "APPLIED",
                JobApplication.updated_at <= now - FOLLOWUP_AFTER,
                JobApplication.updated_at > now - FOLLOWUP_AFTER - FOLLOWUP_WINDOW,
            )
            .order_by(JobApplication.updated_at)
        )
    ).all()
    for app, job in rows:
        user = members[app.user_id]
        context = {
            **common_urls(),
            "user_name": first_name(user),
            "job_title": plain(job.title),
            "company_name": plain(job.company_name),
            "applied_on": india_date(app.applied_at or app.updated_at),
        }
        out.setdefault(user.id, (user, []))[1].append(Candidate("application_followup", str(app.id), context))


async def _queued_job_alerts(db: AsyncSession, now: datetime, out: dict, report: RunReport, enabled: set[str]) -> None:
    """Job alerts held back overnight or by the daily limit."""
    await db.execute(
        delete(PremiumNotice).where(
            PremiumNotice.kind == "job_match", PremiumNotice.sent_at.is_(None), PremiumNotice.created_at < now - QUEUE_MAX_AGE
        )
    )
    await db.commit()
    rows = (
        await db.execute(
            select(PremiumNotice, User)
            .join(User, User.id == PremiumNotice.user_id)
            .where(PremiumNotice.kind == "job_match", PremiumNotice.sent_at.is_(None))
            .order_by(PremiumNotice.created_at)
        )
    ).all()
    for row, user in rows:
        job = await db.get(JobOpportunity, UUID(row.ref), options=(selectinload(JobOpportunity.tags),))
        still_member = (
            user.role != Role.ADMIN and user.premium_value_alerts and await premium_subscription(db, user.id) is not None
        )
        score = await _job_match_score(db, user.id, job) if job is not None and still_member else None
        if job is None or job.status != JobStatus.PUBLISHED or score is None:
            await db.delete(row)
            await db.commit()
            continue
        if row.channel == "push":
            await db.delete(row)
            await db.commit()
            result = await _deliver_job_match(db, user, job, score, now, enabled=enabled)
            if result == "push":
                report.pushes += 1
            elif result == "email":
                report.emails.append((user.email, TRIGGERS["job_match"]))
            continue
        if TRIGGERS["job_match"] not in enabled:
            await db.delete(row)
            await db.commit()
            continue
        out.setdefault(user.id, (user, []))[1].append(
            Candidate("job_match", row.ref, _job_context(user, job, score), queued_row_id=row.id)
        )


async def run_premium_notifications(now: datetime | None = None, *, force: bool = False) -> RunReport:
    """The hourly run: expiry reminders, first-week nudges, application
    follow-ups and queued job alerts, one email per learner per day at most."""
    now = now or datetime.now(timezone.utc)
    report = RunReport()
    if is_quiet(now) and not force:
        report.skipped_quiet = True
        return report
    # One run at a time across app instances, so two can't each pick a
    # different "today's email" for the same learner.
    async with engine.connect() as lock_conn:
        got = await lock_conn.scalar(select(func.pg_try_advisory_lock(RUN_LOCK_KEY)))
        if not got:
            return report
        try:
            await _run(now, report)
        finally:
            await lock_conn.scalar(select(func.pg_advisory_unlock(RUN_LOCK_KEY)))
    if report.emails or report.pushes:
        logger.info("premium notifications: %s emails, %s pushes", len(report.emails), report.pushes)
    return report


async def _run(now: datetime, report: RunReport) -> None:
    async with AsyncSessionLocal() as db:
        if not await premium_on(db):
            return
        enabled = await enabled_triggers(db)
        due = await _expiry_candidates(db, now)
        await _queued_job_alerts(db, now, due, report, enabled)
        await _followup_candidates(db, now, due)
        await _nudge_candidates(db, now, due)

        for user_id, (user, candidates) in due.items():
            fresh = []
            for c in candidates:
                if TRIGGERS[c.kind] not in enabled:
                    continue
                if c.queued_row_id is None and await already_sent(db, user_id, c.kind, c.ref):
                    continue
                fresh.append(c)
            if not fresh:
                continue
            fresh.sort(key=lambda c: (c.priority, c.order))
            if await emailed_today(db, user_id, now):
                report.rolled += len(fresh)
                continue
            pick = fresh[0]
            if pick.queued_row_id is not None:
                row = await db.get(PremiumNotice, pick.queued_row_id)
                if row is None or row.sent_at is not None:
                    continue
                row.sent_at = now
                await db.commit()
            elif not await claim(db, user_id, pick.kind, pick.ref, "email", now):
                continue
            trigger_email(TRIGGERS[pick.kind], user.email, pick.context)
            report.emails.append((user.email, TRIGGERS[pick.kind]))
            report.rolled += len(fresh) - 1


# --- daily admin report --------------------------------------------------------------


async def new_members_between(db: AsyncSession, start: datetime, end: datetime) -> list[dict]:
    """New Premium members in [start, end): paid passes (first pass or renewal)
    and admin grants. [{name, email, plan, amount}]."""
    paid_at = func.coalesce(Order.paid_at, Order.created_at)
    orders = (
        await db.execute(
            select(User.name, User.email, Order.premium_days, Order.amount, Order.currency)
            .join(User, User.id == Order.user_id)
            .where(Order.status == OrderStatus.PAID, Order.premium_days.is_not(None), paid_at >= start, paid_at < end)
            .order_by(paid_at)
        )
    ).all()
    out = [
        {
            "name": name,
            "email": email,
            "plan": period_label(days),
            "amount": rupees(amount) if currency == "INR" else f"{currency} {amount}",
        }
        for name, email, days, amount, currency in orders
    ]
    grants = (
        await db.execute(
            select(User.name, User.email, Subscription.created_at, Subscription.current_period_end)
            .join(User, User.id == Subscription.user_id)
            .where(
                Subscription.plan == SubscriptionPlan.PREMIUM,
                Subscription.granted_by_admin_id.is_not(None),
                Subscription.created_at >= start,
                Subscription.created_at < end,
            )
            .order_by(Subscription.created_at)
        )
    ).all()
    for name, email, created, ends in grants:
        days = round((ends - created).total_seconds() / 86400) if ends else None
        out.append({"name": name, "email": email, "plan": period_label(days), "amount": "Granted"})
    return out

