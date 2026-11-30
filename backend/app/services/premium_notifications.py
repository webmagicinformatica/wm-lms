"""Premium Career notifications (P2-23): what a member hears from us, and when.

What fires
  1. On purchase / grant (immediate): `premium_welcome` (receipt, what's
     included, the first steps they haven't done yet) and a push; a learner
     who still had a live pass gets `premium_renewed` instead. Admin grants
     and extensions get the "gift from the WebMagic team" wording with no
     amount; a returning member (an earlier pass) gets "Welcome back".
     Called from enrollment.fulfill_order (paid orders) and the admin
     grant/extend routes.
  2. First week (hourly run): day 1 `premium_nudge_setup` (setup not done),
     day 3 `premium_nudge_cv` (no CV saved), day 7 `premium_nudge_interview`
     (no finished mock interview), counted from the pass start. Each stays
     due for 3 days, so a send held back by the daily limit goes the next day.
  3. Value alerts:
     a. jobs are published (job feed approval, admin publish): members they
        strongly match (skills match >= 80%, or one of their target roles
        with >= 50%) get a push, or `premium_job_match` by email if they have
        no push. Several matches at once collapse into one push, and a member
        gets at most one job-match push every 4 hours (the rest wait and go
        together). Skills are worked out for all members in a few set-based
        queries per batch of jobs (skills.skills_for_users).
     b. `application_followup` once per application left at Applied for 7
        days (looked at for 7 more days, so old ones never flood in);
     c. a member finishes a course: push "add these skills to your CV".
  4. Pass expiry (hourly run): `premium_expiring` 7, 3 and 1 days before the
     end, `premium_expired` on the day it ends and 3 days later (different
     subject and intro); nothing once they renew. 30-day buyers also see the
     1-year price and saving.

Rules
  - Every send is a PremiumNotice row (unique per user, kind, ref, channel):
    nothing repeats. A push is claimed as sent (sent_at set) before it goes
    and the row is removed only if every browser fails, so a row with
    sent_at NULL is always a queued message, never one in flight.
  - At most one Premium email per learner per India day; when several are
    due the most important goes (expiry > welcome/renewed > value > tips)
    and the rest wait for a later day. The welcome/receipt always goes
    straight away. The "already emailed today?" check and the claim run
    under a per-learner advisory lock, so two paths can't both send.
  - Scheduled sends (the hourly run, and job alerts) wait out quiet hours,
    21:00-08:00 India time; a job alert found at night is queued for the
    morning (dropped after 3 days).
  - Preferences on User: premium_tips_email (nudges), premium_value_alerts
    (job matches, follow-ups, course skills), premium_expiry_reminders.
  - Never to admins; member-only messages need a live pass.
  - Emails are rendered with free text HTML-escaped in the body and plain in
    the subject (mailer html_keys); only HTML_KEYS values are markup.
"""

import html
import logging
import re
import uuid
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import delete, exists, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased, selectinload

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
from app.models.premium_autopay import PremiumAutopayCharge
from app.models.premium_notice import PremiumNotice
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionStatus
from app.models.user import Role, User
from app.services.error_log import record_error
from app.services.mailer import trigger_email
from app.services.premium import held_premium_clause, pass_price, premium_pass_clauses, premium_plan, premium_subscription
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
# Context values that are markup; everything else is escaped in the body.
HTML_KEYS = frozenset({"features_list", "yearly_offer", "receipt_lines", "first_steps"})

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
JOB_PUSH_GAP = timedelta(hours=4)  # at most one job-match push per member in this time
RUN_LOCK_KEY = 0x50524D4E  # pg advisory lock for the hourly run ("PRMN")

DEFAULT_FEATURES = [
    "Every certification mock test: full timed exams with an AI tutor and a study plan after every exam",
    "Job matches: roles picked for your skills and goals, with a weekly email of new ones",
    "CV builder and ATS check: a clean CV, checked against real job posts",
    "AI mock interviews: practice questions for your target role, scored with feedback",
    "Cover letters and an application tracker",
]

# Email copy for the first steps (keys from getting_started()): heading, line, link text.
STEP_COPY = {
    "setup": (
        "Finish your setup",
        "About 3 minutes. Tell us the role you want, so job matches, CV tailoring and the AI coach fit you.",
        "Finish setup",
    ),
    "cv": (
        "Upload your CV",
        "We read it into the CV builder, and you can check it against any job on the site.",
        "Upload your CV",
    ),
    "ats": (
        "Run your first ATS check",
        "Check your CV against a job you like and see which keywords are missing.",
        "Run an ATS check",
    ),
    "interview": (
        "Try a mock interview",
        "About 15 minutes, with a score and feedback on every answer.",
        "Start a mock interview",
    ),
    "application": (
        "Track your first application",
        "Mark a job as Applied in your tracker, and we'll remind you to follow up.",
        "Open your tracker",
    ),
}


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
    """Free text (names, job titles from company feeds) as one plain line.
    The mailer escapes it for the HTML body (html_keys), so it is not
    stripped here; line breaks go so it can't break the subject."""
    return re.sub(r"\s+", " ", text or "").strip()


def lower_first(text: str) -> str:
    return text[:1].lower() + text[1:]


def first_name(user) -> str:
    return plain(user.name).split(" ")[0] or "there"


@dataclass(frozen=True)
class Member:
    """What a send needs about a learner, as plain values (safe to use after
    a rollback, unlike an ORM row)."""

    id: UUID
    email: str
    name: str

    @classmethod
    def of(cls, user: User) -> "Member":
        return cls(user.id, user.email, user.name or "")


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


def send_premium_email(key: str, to_email: str, context: dict[str, str]) -> None:
    trigger_email(key, to_email, context, html_keys=HTML_KEYS)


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


async def release(db: AsyncSession, user_id: UUID, kind: str, ref: str, channel: str) -> None:
    """Undo a claim whose send failed, so it can be tried again later."""
    await db.execute(
        delete(PremiumNotice).where(
            PremiumNotice.user_id == user_id,
            PremiumNotice.kind == kind,
            PremiumNotice.ref == ref,
            PremiumNotice.channel == channel,
        )
    )
    await db.commit()


def _lock_key(user_id: UUID) -> int:
    return int.from_bytes(user_id.bytes[:8], "big", signed=True)


async def lock_member(db: AsyncSession, user_id: UUID) -> None:
    """Per-learner transaction lock: held until the caller's next commit or
    rollback, so check-then-claim steps for one learner never interleave
    (the hourly run, job alerts and other app instances)."""
    await db.execute(select(func.pg_advisory_xact_lock(_lock_key(user_id))))


async def claim_daily_email(
    db: AsyncSession,
    user_id: UUID,
    now: datetime,
    *,
    kind: str,
    ref: str | None = None,
    queued_row_id: UUID | None = None,
) -> str:
    """Takes today's one Premium email for this message, atomically.
    Returns 'sent' (claimed: send it), 'used' (they've had one today) or
    'dup' (this message was already sent or claimed elsewhere)."""
    await lock_member(db, user_id)
    if await emailed_today(db, user_id, now):
        await db.commit()
        return "used"
    if queued_row_id is not None:
        got = await db.scalar(
            update(PremiumNotice)
            .where(PremiumNotice.id == queued_row_id, PremiumNotice.sent_at.is_(None))
            .values(sent_at=now)
            .returning(PremiumNotice.id)
        )
    else:
        got = await db.scalar(
            insert(PremiumNotice)
            .values(user_id=user_id, kind=kind, ref=ref, channel="email", sent_at=now, created_at=now)
            .on_conflict_do_nothing(constraint="uq_premium_notice")
            .returning(PremiumNotice.id)
        )
    await db.commit()
    return "sent" if got is not None else "dup"


async def user_push_subscriptions(db: AsyncSession, user_id: UUID) -> list[PushSubscription]:
    return list(await db.scalars(select(PushSubscription).where(PushSubscription.user_id == user_id)))


async def push_to_user(db: AsyncSession, user_id: UUID, *, title: str, body: str, url: str, tag: str) -> int:
    """Pushes to every browser the learner subscribed; returns how many got
    it (0 on any error, so the caller can release its claim)."""
    from app.services.notifications import send_push

    try:
        subs = await user_push_subscriptions(db, user_id)
        if not subs:
            return 0
        sent, _ = await send_push(db, subs, title=title, body=body, url=url, tag=tag)
        return sent
    except Exception as exc:
        logger.exception("premium push failed")
        await db.rollback()
        await record_error(exc, source="premium_notifications", method="push", path=str(user_id))
        return 0


def _fire_and_forget(coro) -> None:
    from app.services.notifications import fire_and_forget

    fire_and_forget(coro)


# --- 1. on purchase / grant ------------------------------------------------------------


def _first_steps_html(steps: list[dict], returning: bool) -> str:
    """The first three unfinished steps, as numbered paragraphs (the first
    with a button); a dashboard button when everything is done."""
    home = html.escape(site_url("/student/career/home"))
    if not steps:
        return f'<a class="btn" href="{home}">Open your Career home</a>'
    heading = "Pick up where you left off" if returning else (
        "Your first step" if len(steps) == 1 else f"{min(len(steps), 3)} first steps"
    )
    parts = [f"<h2>{heading}</h2>"]
    for n, step in enumerate(steps[:3], start=1):
        title, line, link = STEP_COPY.get(step["key"], (step["label"], step["hint"], "Open"))
        url = html.escape(site_url(step["href"]))
        parts.append(f"<p><strong>{n}. {html.escape(title)}.</strong> {html.escape(line)}")
        if n == 1:
            parts.append(f'</p><a class="btn" href="{url}">{html.escape(link)}</a>')
        else:
            parts.append(f' <a href="{url}">{html.escape(link)}</a></p>')
    parts.append(
        f'<p>Your <a href="{home}">Career home</a> keeps it all on one page: your best job matches, CV score, '
        "next mock interview and applications.</p>"
    )
    return "".join(parts)


def _receipt_lines(
    *, renewed: bool, granted: bool, period: str, valid_until: str, amount_paid: str, paid_on: str
) -> str:
    e = html.escape
    lines = [f"<strong>{'Added' if renewed else 'Plan'}:</strong> Premium Career, {e(period)}"]
    if not granted:
        lines.append(f"<strong>Amount paid:</strong> {e(amount_paid)}")
        if paid_on:
            lines.append(f"<strong>Paid on:</strong> {e(paid_on)}")
    lines.append(f"<strong>{'Now valid until' if renewed else 'Valid until'}:</strong> {e(valid_until)}")
    if granted:
        lines.append("A gift from the WebMagic team")
    return "<br>".join(lines)


async def _had_earlier_pass(db: AsyncSession, user_id: UUID, sub: Subscription) -> bool:
    return bool(
        await db.scalar(
            select(
                exists().where(
                    Subscription.user_id == user_id,
                    Subscription.plan == SubscriptionPlan.PREMIUM,
                    Subscription.id != sub.id,
                    # An auto-pay checkout that was never paid is not a pass.
                    held_premium_clause(),
                )
            )
        )
    )


async def send_receipt(
    db: AsyncSession,
    user: User,
    sub: Subscription,
    *,
    renewed: bool,
    ref: str,
    days: int | None,
    granted: bool,
    amount_paid: str = "",
    order_ref: str = "",
    paid_on: str = "",
) -> bool:
    """premium_welcome or premium_renewed, straight away, plus a push.
    Returns False when nothing was emailed (admin, or the trigger is off),
    so a paid order can fall back to the generic purchase_confirmation."""
    if user.role == Role.ADMIN:
        return False
    member = Member.of(user)
    kind = "renewed" if renewed else "welcome"
    valid_until = india_date(sub.current_period_end) if sub.current_period_end else "no end date"
    returning = not renewed and await _had_earlier_pass(db, user.id, sub)
    steps = [] if renewed else [s for s in await getting_started(db, user) if not s["done"]]

    if renewed and granted:
        title, body, url = (
            "Premium Career extended",
            f"Good news: your Premium Career pass has been extended to {valid_until}.",
            site_url("/student"),
        )
    elif renewed:
        title, body, url = (
            "Premium Career renewed",
            f"Thank you. Your pass now runs until {valid_until}.",
            site_url("/student"),
        )
    else:
        title = "Welcome back to Premium Career" if returning else "Welcome to Premium Career"
        if steps and steps[0]["key"] == "setup":
            body = "Your pass is active. Start with the 3-minute setup so everything fits you."
        elif steps:
            body = f"Your pass is active. Next: {lower_first(steps[0]['label'])}."
        else:
            body = "Your pass is active and everything is ready on your dashboard."
        url = site_url(steps[0]["href"] if steps else "/student")
    _fire_and_forget(_receipt_push(member.id, kind, ref, title, body, url))

    key = TRIGGERS[kind]
    if key not in await enabled_triggers(db):
        return False
    if not await claim(db, member.id, kind, ref, "email", datetime.now(timezone.utc)):
        return True  # already sent for this order/grant
    plan = await premium_plan(db)
    period = period_label(days)
    if granted:
        welcome_line = (
            "the WebMagic team has given you a Premium Career pass. It's active now and everything is ready for you."
        )
        closing = "We'll remind you before your pass ends. Questions? Just reply to this email."
    else:
        welcome_line = (
            "welcome back, and thank you for coming back. Your pass is active again and everything you saved is "
            "still here."
            if returning
            else "thank you for joining. Your pass is active and everything is ready for you."
        )
        closing = (
            f"{order_ref}. Passes never renew by themselves. Questions? Just reply to this email."
            if renewed
            else f"{order_ref}. Your pass does not renew by itself, so nothing more will be charged; we'll remind "
            "you before it ends. Questions? Just reply to this email."
        )
    context = {
        **common_urls(),
        "user_name": first_name(member),
        "plan_period": period,
        "amount_paid": amount_paid if not granted else "Nil",
        "paid_on": paid_on,
        "valid_until": valid_until,
        "order_ref": order_ref,
        "features_list": features_list(plan),
        "receipt_lines": _receipt_lines(
            renewed=renewed, granted=granted, period=period, valid_until=valid_until, amount_paid=amount_paid, paid_on=paid_on
        ),
        "closing_note": closing,
        "welcome_heading": "Welcome back to Premium Career" if returning else "Welcome to Premium Career",
        "welcome_line": welcome_line,
        "first_steps": _first_steps_html(steps, returning),
        "renewed_heading": "Your pass has been extended" if granted else "Thank you for renewing",
        "renewed_line": (
            "good news: the WebMagic team has extended your Premium Career pass. The new time starts where your "
            "old pass ended, so you lose nothing."
            if granted
            else "thank you. Your Premium Career pass has been extended. The new time starts where your old pass "
            "ended, so you lose nothing."
        ),
    }
    send_premium_email(key, member.email, context)
    return True


async def _receipt_push(user_id: UUID, kind: str, ref: str, title: str, body: str, url: str) -> None:
    async with AsyncSessionLocal() as db:
        try:
            if not await user_push_subscriptions(db, user_id):
                return
            # Claimed as sent before it goes; removed again if no browser got it.
            if not await claim(db, user_id, kind, ref, "push", datetime.now(timezone.utc)):
                return
            if not await push_to_user(db, user_id, title=title, body=body, url=url, tag=f"premium-{kind}"):
                await release(db, user_id, kind, ref, "push")
        except Exception as exc:
            logger.exception("premium receipt push failed")
            await record_error(exc, source="premium_notifications", method="receipt_push", path=str(user_id))


def short_order_ref(order: Order) -> str:
    return "Order WM-" + str(order.id)[:8].upper()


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
            granted=False,
            amount_paid=rupees(order.amount) if order.currency == "INR" else f"{order.currency} {order.amount}",
            order_ref=short_order_ref(order),
            paid_on=india_date(order.paid_at or datetime.now(timezone.utc)),
        )
    except Exception as exc:  # a notification must never fail a payment
        logger.exception("premium purchase notification failed")
        await db.rollback()
        await record_error(exc, source="premium_notifications", method="purchase", path=str(order.id))
        return False


async def on_premium_granted(db: AsyncSession, user: User, sub: Subscription, *, renewed: bool, days: int | None, stamp: str) -> None:
    """From the admin grant / extend routes: same emails, 'gift' wording and no amount."""
    try:
        await send_receipt(db, user, sub, renewed=renewed, ref=f"grant:{sub.id}:{stamp}", days=days, granted=True)
    except Exception as exc:
        logger.exception("premium grant notification failed")
        await db.rollback()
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


# --- 3a. jobs published ----------------------------------------------------------------


@dataclass(frozen=True)
class JobInfo:
    """A published job as plain values, with its required skills normalised."""

    id: UUID
    slug: str
    title: str
    company: str
    location: str
    work_mode: str | None
    created_at: datetime
    required: tuple[tuple[str, str], ...]  # (normalised key, display name)

    @property
    def ref(self) -> str:
        return str(self.id)

    @classmethod
    def of(cls, job: JobOpportunity) -> "JobInfo":
        from app.services.skills import norm

        required = {norm(t.name): t.name for t in job.tags if norm(t.name)}
        mode = job.work_mode.value if job.work_mode else None
        return cls(
            id=job.id,
            slug=job.slug,
            title=plain(job.title),
            company=plain(job.company_name),
            location=plain(job.location) or (mode.title() if mode else "India"),
            work_mode=mode,
            created_at=job.created_at,
            required=tuple(required.items()),
        )


@dataclass(frozen=True)
class Match:
    job: JobInfo
    score: int
    fit: bool  # qualified through a target role rather than the 80% skills match

    @property
    def reason(self) -> str:
        """What the email and push say: the number only when it is 80 or more."""
        if self.score >= JOB_MATCH_SCORE:
            return f"{self.score}% match with your skills"
        return "Matches your target role"


def _skills_score(job: JobInfo, skills: dict[str, bool]) -> int:
    """Same rule as skills.match_job: verified skills count fully, self-declared half."""
    if not job.required:
        return 0
    points = sum((1 if skills[key] else 0.5) for key, _ in job.required if key in skills)
    return round(100 * points / len(job.required))


async def load_jobs(db: AsyncSession, job_ids) -> list[JobInfo]:
    ids = list(dict.fromkeys(job_ids))
    if not ids:
        return []
    jobs = await db.scalars(
        select(JobOpportunity)
        .where(JobOpportunity.id.in_(ids), JobOpportunity.status == JobStatus.PUBLISHED)
        .options(selectinload(JobOpportunity.tags))
    )
    return [JobInfo.of(j) for j in jobs]


async def find_matches(db: AsyncSession, user_ids, jobs: list[JobInfo]) -> dict[UUID, list[Match]]:
    """Which of these jobs each learner strongly matches, best first, in a
    handful of queries however many learners and jobs there are."""
    from app.services.career_profile import preference_fit
    from app.services.skills import skills_for_users

    keys = {key for job in jobs for key, _ in job.required}
    if not keys:
        return {}
    skills = await skills_for_users(db, user_ids, keys)
    # Below JOB_MATCH_FIT_SCORE nothing qualifies, so only learners with some
    # overlap are scored, and only the near misses need their career profile.
    scores: dict[UUID, list[tuple[JobInfo, int]]] = {}
    for uid, mine in skills.items():
        for job in jobs:
            score = _skills_score(job, mine)
            if score >= JOB_MATCH_FIT_SCORE:
                scores.setdefault(uid, []).append((job, score))
    need_profile = [uid for uid, rows in scores.items() if any(s < JOB_MATCH_SCORE for _, s in rows)]
    answers: dict[UUID, dict] = {}
    for start in range(0, len(need_profile), 5000):
        chunk = need_profile[start : start + 5000]
        rows = await db.execute(select(CareerProfile.user_id, CareerProfile.answers).where(CareerProfile.user_id.in_(chunk)))
        answers.update((uid, a) for uid, a in rows.all())
    out: dict[UUID, list[Match]] = {}
    for uid, rows in scores.items():
        for job, score in rows:
            if score >= JOB_MATCH_SCORE:
                out.setdefault(uid, []).append(Match(job, score, False))
            elif preference_fit(answers.get(uid), job.title, job.location, job.work_mode):
                out.setdefault(uid, []).append(Match(job, score, True))
    for found in out.values():
        found.sort(key=lambda m: -m.score)
    return out


def _job_context(member: Member, match: Match, published: datetime) -> dict[str, str]:
    job = match.job
    return {
        **common_urls(),
        "user_name": first_name(member),
        "job_title": job.title,
        "company_name": job.company,
        "job_location": job.location,
        "match_score": str(match.score),
        "match_reason": match.reason,
        "published_on": india_date(published),
        "job_url": site_url(f"/jobs/{job.slug}"),
    }


async def _push_job_matches(db: AsyncSession, user_id: UUID, matches: list[Match]) -> bool:
    """One push for one or more new matches (several collapse into one)."""
    if len(matches) == 1:
        m = matches[0]
        return bool(
            await push_to_user(
                db,
                user_id,
                title=f"New job for you: {m.job.title}"[:120],
                body=f"{m.job.company} · {m.reason}. See how ready you are and apply."[:300],
                url=site_url(f"/jobs/{m.job.slug}"),
                tag=f"job-{m.job.id}",
            )
        )
    top = matches[0]
    return bool(
        await push_to_user(
            db,
            user_id,
            title=f"{len(matches)} new jobs match you",
            body=f"Including {top.job.title} at {top.job.company}. See them all in your job matches."[:300],
            url=site_url("/student/career"),
            tag="job-matches",
        )
    )


async def _last_job_push(db: AsyncSession, user_id: UUID) -> datetime | None:
    return await db.scalar(
        select(func.max(PremiumNotice.sent_at)).where(
            PremiumNotice.user_id == user_id, PremiumNotice.kind == "job_match", PremiumNotice.channel == "push"
        )
    )


async def _queue(db: AsyncSession, user_id: UUID, refs: list[str], channel: str, created_at: datetime) -> int:
    """Queued ledger rows (sent_at NULL) for job alerts to deliver later."""
    if not refs:
        return 0
    rows = [
        {"id": uuid.uuid4(), "user_id": user_id, "kind": "job_match", "ref": ref, "channel": channel, "sent_at": None, "created_at": created_at}
        for ref in refs
    ]
    got = list(
        await db.scalars(
            insert(PremiumNotice).values(rows).on_conflict_do_nothing(constraint="uq_premium_notice").returning(PremiumNotice.id)
        )
    )
    await db.commit()
    return len(got)


async def _claim_push(db: AsyncSession, user_id: UUID, now: datetime, refs: list[str]) -> set[str] | None:
    """Claims a job-match push for these jobs (rows written as sent). None
    while the member is inside JOB_PUSH_GAP since their last one."""
    await lock_member(db, user_id)
    last = await _last_job_push(db, user_id)
    if last is not None and now - last < JOB_PUSH_GAP:
        await db.commit()
        return None
    rows = [
        {"id": uuid.uuid4(), "user_id": user_id, "kind": "job_match", "ref": ref, "channel": "push", "sent_at": now, "created_at": now}
        for ref in refs
    ]
    got = set(
        await db.scalars(
            insert(PremiumNotice).values(rows).on_conflict_do_nothing(constraint="uq_premium_notice").returning(PremiumNotice.ref)
        )
    )
    await db.commit()
    return got


async def _alert_member(
    db: AsyncSession, member: Member, fresh: list[Match], has_push: bool, enabled: set[str]
) -> tuple[str, int]:
    """New matches for one member, from a publish: push (collapsed, at most
    one per JOB_PUSH_GAP), else the day's email for the best one, else queue.
    Returns (what happened, how many)."""
    now = datetime.now(timezone.utc)  # per member: a long batch may cross into quiet hours
    quiet = is_quiet(now)
    refs = [m.job.ref for m in fresh]
    if has_push:
        if quiet:
            return "queued", await _queue(db, member.id, refs, "push", now)
        claimed = await _claim_push(db, member.id, now, refs)
        if claimed is None:
            return "queued", await _queue(db, member.id, refs, "push", now)
        mine = [m for m in fresh if m.job.ref in claimed]
        if not mine:
            return "none", 0
        if await _push_job_matches(db, member.id, mine):
            return "push", 1
        # No browser got it: release the claim and fall back to email.
        await db.execute(
            delete(PremiumNotice).where(
                PremiumNotice.user_id == member.id,
                PremiumNotice.kind == "job_match",
                PremiumNotice.channel == "push",
                PremiumNotice.ref.in_([m.job.ref for m in mine]),
            )
        )
        await db.commit()
        fresh = mine
    if TRIGGERS["job_match"] not in enabled:
        return "none", 0
    if quiet:
        return "queued", await _queue(db, member.id, [m.job.ref for m in fresh], "email", now)
    best, rest = fresh[0], [m.job.ref for m in fresh[1:]]
    result = await claim_daily_email(db, member.id, now, kind="job_match", ref=best.job.ref)
    if result == "used":
        return "queued", await _queue(db, member.id, [best.job.ref, *rest], "email", now)
    queued = await _queue(db, member.id, rest, "email", now)
    if result == "dup":
        return ("queued", queued) if queued else ("none", 0)
    send_premium_email(TRIGGERS["job_match"], member.email, _job_context(member, best, now))
    return "email", 1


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


async def _alert_members(db: AsyncSession, *conditions) -> dict[UUID, Member]:
    """Members who want value alerts and haven't turned job alerts off."""
    alerts_off = select(JobAlertPref.user_id).where(JobAlertPref.enabled.is_(False))
    return {
        u.id: Member.of(u)
        for u, _ in await _members(db, User.premium_value_alerts.is_(True), User.id.not_in(alerts_off), *conditions)
    }


async def _push_user_ids(db: AsyncSession, user_ids) -> set[UUID]:
    ids = list(user_ids)
    out: set[UUID] = set()
    for start in range(0, len(ids), 5000):
        out.update(
            await db.scalars(
                select(PushSubscription.user_id).where(PushSubscription.user_id.in_(ids[start : start + 5000])).distinct()
            )
        )
    return out


async def notify_jobs_published(job_ids: list[UUID]) -> dict[str, int]:
    """Run after jobs go live (BackgroundTasks): one pass for the whole batch,
    so a bulk approval computes member skills once and each member gets at
    most one push for it."""
    counts = {"push": 0, "email": 0, "queued": 0, "failed": 0}
    async with AsyncSessionLocal() as db:
        try:
            if not await premium_on(db):
                return counts
            jobs = await load_jobs(db, job_ids)
            if not jobs:
                return counts
            enabled = await enabled_triggers(db)
            members = await _alert_members(db)
            matches = await find_matches(db, list(members), jobs)
            matches = {uid: found for uid, found in matches.items() if uid in members}
            if not matches:
                return counts
            seen: set[tuple[UUID, str]] = set()
            uids = list(matches)
            for start in range(0, len(uids), 5000):
                seen.update(
                    (uid, ref)
                    for uid, ref in (
                        await db.execute(
                            select(PremiumNotice.user_id, PremiumNotice.ref).where(
                                PremiumNotice.kind == "job_match",
                                PremiumNotice.ref.in_([j.ref for j in jobs]),
                                PremiumNotice.user_id.in_(uids[start : start + 5000]),
                            )
                        )
                    ).all()
                )
            push_users = await _push_user_ids(db, uids)
        except Exception as exc:
            logger.exception("job match alerts failed")
            await record_error(exc, source="premium_notifications", method="jobs_published", path=",".join(map(str, job_ids))[:300])
            return counts
        for uid, found in matches.items():
            fresh = [m for m in found if (uid, m.job.ref) not in seen]
            if not fresh:
                continue
            try:
                result, n = await _alert_member(db, members[uid], fresh, uid in push_users, enabled)
                if result in counts:
                    counts[result] += n
            except Exception as exc:  # one learner's failure never stops the rest
                counts["failed"] += 1
                await db.rollback()
                logger.exception("job match alert for %s failed", uid)
                await record_error(exc, source="premium_notifications", method="job_alert", path=str(uid))
    return counts


async def notify_job_published(job_id: UUID) -> dict[str, int]:
    """One job went live (admin create / publish)."""
    return await notify_jobs_published([job_id])


async def job_match_refs_sent(db: AsyncSession, user_ids, job_ids) -> set[tuple[UUID, str]]:
    """(user, job id) pairs already sent as an instant job alert, so the
    weekly job-alert email can leave them out."""
    uids, refs = list(user_ids), [str(j) for j in job_ids]
    if not uids or not refs:
        return set()
    out: set[tuple[UUID, str]] = set()
    for start in range(0, len(uids), 5000):
        out.update(
            (uid, ref)
            for uid, ref in (
                await db.execute(
                    select(PremiumNotice.user_id, PremiumNotice.ref).where(
                        PremiumNotice.kind == "job_match",
                        PremiumNotice.sent_at.is_not(None),
                        PremiumNotice.ref.in_(refs),
                        PremiumNotice.user_id.in_(uids[start : start + 5000]),
                    )
                )
            ).all()
        )
    return out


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
            if course is None:
                return False
            skills = course_skill_names(course)[:4]
            title = f"You finished {course.title}"[:120]
            # Claimed as sent before it goes; removed again if no browser got it.
            if not await claim(db, user_id, "course_skills", str(course_id), "push", datetime.now(timezone.utc)):
                return False
            body = (
                f"Add {', '.join(skills)} to your CV so job matches and ATS checks count them."
                if skills
                else "Add what you learned to your CV so job matches and ATS checks count it."
            )
            sent = await push_to_user(
                db, user_id, title=title, body=body[:300], url=site_url("/student/cv"), tag=f"course-done-{course_id}"
            )
            if not sent:
                await release(db, user_id, "course_skills", str(course_id), "push")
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


Due = dict[UUID, tuple[Member, list[Candidate]]]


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


async def _matches_since_end(db: AsyncSession, ends: dict[UUID, datetime]) -> dict[UUID, int]:
    """For the second 'pass has ended' email: how many strong matches were
    published since each learner's pass ended."""
    if not ends:
        return {}
    since = min(ends.values())
    jobs = [
        JobInfo.of(j)
        for j in await db.scalars(
            select(JobOpportunity)
            .where(JobOpportunity.status == JobStatus.PUBLISHED, JobOpportunity.created_at >= since)
            .options(selectinload(JobOpportunity.tags))
            .limit(500)
        )
    ]
    found = await find_matches(db, list(ends), jobs)
    return {uid: sum(1 for m in found.get(uid, []) if m.job.created_at >= end) for uid, end in ends.items()}


async def _expiry_candidates(db: AsyncSession, now: datetime) -> Due:
    out: Due = {}
    today = now.astimezone(IST).date()

    # Still live, ending within the week, and no other live pass that runs
    # longer (open-ended or ending later): that learner has already renewed.
    # Members whose monthly auto-pay is on (P7) are left out too: their
    # renewal is expected, so "your pass ends" would be wrong. A failed,
    # halted or cancelled auto-pay gets the reminders like a pass.
    horizon = now + timedelta(days=EXPIRING_DAYS[0] + 1)
    covered_later = select(Subscription.user_id).where(
        *premium_pass_clauses(),
        (Subscription.current_period_end.is_(None)) | (Subscription.current_period_end > horizon),
    )
    renewing = select(Subscription.user_id).where(
        Subscription.plan == SubscriptionPlan.PREMIUM,
        Subscription.status == SubscriptionStatus.ACTIVE,
        Subscription.autopay_state == "active",
    )
    for user, sub in await _members(
        db,
        User.premium_expiry_reminders.is_(True),
        Subscription.current_period_end.is_not(None),
        Subscription.current_period_end <= horizon,
        User.id.not_in(covered_later),
        User.id.not_in(renewing),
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
        out.setdefault(user.id, (Member.of(user), []))[1].append(Candidate("expiring", ref, context))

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
                # A renewal payment running a little late isn't "your pass ended".
                User.id.not_in(renewing),
            )
            .order_by(User.id, Subscription.current_period_end.desc())
        )
    ).all()
    ended: list[tuple[User, Subscription, str]] = []
    seen: set[UUID] = set()
    for user, sub in rows:
        if user.id in seen:
            continue
        seen.add(user.id)
        since = (today - sub.current_period_end.astimezone(IST).date()).days
        ended.append((user, sub, "0d" if since < EXPIRED_AGAIN_AFTER_DAYS else f"{EXPIRED_AGAIN_AFTER_DAYS}d"))
    # Only for second reminders that haven't gone yet (a handful a day).
    second = {}
    for user, sub, stage in ended:
        end_day = sub.current_period_end.astimezone(IST).date()
        if stage != "0d" and not await already_sent(db, user.id, "expired", f"{stage}:{end_day.isoformat()}"):
            second[user.id] = sub.current_period_end
    new_matches = await _matches_since_end(db, second)
    for user, sub, stage in ended:
        end_day = sub.current_period_end.astimezone(IST).date()
        end_text = india_date(sub.current_period_end)
        if stage == "0d":
            copy = {
                "expired_subject": "Your Premium Career pass has ended",
                "expired_heading": "Your Premium pass has ended",
                "expired_intro": (
                    f"your Premium Career pass ended on {end_text}. Your CV, applications and interview history "
                    "are saved, and your courses carry on as before. Renew any time to pick up where you left off."
                ),
            }
        else:
            n = new_matches.get(user.id, 0)
            missed = (
                f"Since then, {n} new {'job that matches' if n == 1 else 'jobs that match'} your skills and goals "
                f"{'has' if n == 1 else 'have'} been published. "
                if n
                else ""
            )
            copy = {
                "expired_subject": "Your CV and job matches are waiting for you",
                "expired_heading": "Your CV and job matches are waiting",
                "expired_intro": (
                    f"your Premium Career pass ended on {end_text}. {missed}Your CV, applications and interview "
                    "history are all saved, so renewing picks up exactly where you left off."
                ),
            }
        context = {
            **common_urls(),
            **await _price_context(db, await _was_monthly(db, user.id, sub)),
            **copy,
            "user_name": first_name(user),
            "end_date": end_text,
        }
        out.setdefault(user.id, (Member.of(user), []))[1].append(
            Candidate("expired", f"{stage}:{end_day.isoformat()}", context)
        )
    return out


async def _nudge_candidates(db: AsyncSession, now: datetime, out: Due) -> None:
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
            out.setdefault(user.id, (Member.of(user), []))[1].append(Candidate(kind, str(sub.id), context, order=days))


async def _followup_candidates(db: AsyncSession, now: datetime, out: Due) -> None:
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
        out.setdefault(user.id, (Member.of(user), []))[1].append(Candidate("application_followup", str(app.id), context))


async def _queued_job_alerts(db: AsyncSession, now: datetime, out: Due, report: RunReport, enabled: set[str]) -> None:
    """Job alerts held back overnight, by the push gap or by the daily email
    limit. Pushes go here (collapsed into one per member); emails become
    candidates for the day's one email, so expiry still wins. Every row with
    sent_at NULL is queued: a push in flight is already marked sent."""
    await db.execute(
        delete(PremiumNotice).where(
            PremiumNotice.sent_at.is_(None), PremiumNotice.kind == "job_match", PremiumNotice.created_at < now - QUEUE_MAX_AGE
        )
    )
    await db.commit()
    rows = (
        await db.execute(
            select(PremiumNotice.id, PremiumNotice.user_id, PremiumNotice.ref, PremiumNotice.channel, PremiumNotice.created_at)
            .where(PremiumNotice.sent_at.is_(None), PremiumNotice.kind == "job_match")
            .order_by(PremiumNotice.created_at)
        )
    ).all()
    if not rows:
        return
    user_ids = {r.user_id for r in rows}
    members = await _alert_members(db, User.id.in_(user_ids))
    jobs: list[JobInfo] = []
    refs = list({r.ref for r in rows})
    for start in range(0, len(refs), 5000):
        jobs += await load_jobs(db, [UUID(r) for r in refs[start : start + 5000]])
    found = await find_matches(db, list(members), jobs)
    match_by = {(uid, m.job.ref): m for uid, ms in found.items() for m in ms}

    # No longer a member, job unpublished, or no longer a strong match.
    gone = [r.id for r in rows if r.user_id not in members or (r.user_id, r.ref) not in match_by]
    if gone:
        await db.execute(delete(PremiumNotice).where(PremiumNotice.id.in_(gone)))
        await db.commit()
    live = [r for r in rows if r.id not in set(gone)]
    push_users = await _push_user_ids(db, {r.user_id for r in live if r.channel == "push"})
    email_on = TRIGGERS["job_match"] in enabled

    by_user: dict[UUID, list] = {}
    for r in live:
        by_user.setdefault(r.user_id, []).append(r)
    for uid, mine in by_user.items():
        member = members[uid]
        try:
            pushes = [r for r in mine if r.channel == "push"]
            emails = [(r.id, r.ref, r.created_at) for r in mine if r.channel == "email"]
            to_email = []  # push rows that can't be pushed: (ref, created_at)
            if pushes and uid in push_users:
                await lock_member(db, uid)
                last = await _last_job_push(db, uid)
                if last is not None and now - last < JOB_PUSH_GAP:
                    await db.commit()  # wait for the gap; they stay queued
                else:
                    claimed = set(
                        await db.scalars(
                            update(PremiumNotice)
                            .where(PremiumNotice.id.in_([r.id for r in pushes]), PremiumNotice.sent_at.is_(None))
                            .values(sent_at=now)
                            .returning(PremiumNotice.id)
                        )
                    )
                    await db.commit()
                    sent_rows = [r for r in pushes if r.id in claimed]
                    if sent_rows:
                        ms = sorted((match_by[(uid, r.ref)] for r in sent_rows), key=lambda m: -m.score)
                        if await _push_job_matches(db, uid, ms):
                            report.pushes += 1
                        else:
                            to_email += [(r.ref, r.created_at) for r in sent_rows]
                            await db.execute(delete(PremiumNotice).where(PremiumNotice.id.in_([r.id for r in sent_rows])))
                            await db.commit()
            elif pushes:
                # They've turned push off since: email instead.
                to_email += [(r.ref, r.created_at) for r in pushes]
                await db.execute(delete(PremiumNotice).where(PremiumNotice.id.in_([r.id for r in pushes])))
                await db.commit()
            if to_email and email_on:
                for ref, created in to_email:
                    row_id = await db.scalar(
                        insert(PremiumNotice)
                        .values(user_id=uid, kind="job_match", ref=ref, channel="email", sent_at=None, created_at=created)
                        .on_conflict_do_nothing(constraint="uq_premium_notice")
                        .returning(PremiumNotice.id)
                    )
                    if row_id is not None:
                        emails.append((row_id, ref, created))
                await db.commit()
            if not email_on:
                if emails:
                    await db.execute(delete(PremiumNotice).where(PremiumNotice.id.in_([e[0] for e in emails])))
                    await db.commit()
                continue
            for row_id, ref, created in emails:
                m = match_by[(uid, ref)]
                out.setdefault(uid, (member, []))[1].append(
                    Candidate("job_match", ref, _job_context(member, m, created), queued_row_id=row_id, order=-m.score)
                )
        except Exception as exc:
            await db.rollback()
            logger.exception("queued job alerts for %s failed", uid)
            await record_error(exc, source="premium_notifications", method="queued_job_alerts", path=str(uid))


async def run_premium_notifications(now: datetime | None = None, *, force: bool = False) -> RunReport:
    """The hourly run: expiry reminders, first-week nudges, application
    follow-ups and queued job alerts, one email per learner per day at most."""
    now = now or datetime.now(timezone.utc)
    report = RunReport()
    if is_quiet(now) and not force:
        report.skipped_quiet = True
        return report
    # One run at a time across app instances (per-learner locks also guard
    # against the job-alert path).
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

        for user_id, (member, candidates) in due.items():
            try:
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
                for i, pick in enumerate(fresh):
                    result = await claim_daily_email(
                        db, user_id, now, kind=pick.kind, ref=pick.ref, queued_row_id=pick.queued_row_id
                    )
                    if result == "dup":
                        continue  # sent elsewhere meanwhile: try the next one
                    if result == "used":
                        report.rolled += len(fresh) - i
                        break
                    send_premium_email(TRIGGERS[pick.kind], member.email, pick.context)
                    report.emails.append((member.email, TRIGGERS[pick.kind]))
                    report.rolled += len(fresh) - i - 1
                    break
            except Exception as exc:
                await db.rollback()
                logger.exception("premium notifications for %s failed", user_id)
                await record_error(exc, source="premium_notifications", method="run", path=str(user_id))


# --- daily admin report --------------------------------------------------------------


async def new_members_between(db: AsyncSession, start: datetime, end: datetime) -> list[dict]:
    """Premium passes in [start, end): paid passes, each tagged New or Renewal
    (an earlier pass or paid Premium order), and admin grants (Granted).
    [{name, email, plan, amount, tag}]."""
    paid_at = func.coalesce(Order.paid_at, Order.created_at)
    earlier = aliased(Order)
    renewal = (
        exists().where(
            Subscription.user_id == Order.user_id,
            Subscription.plan == SubscriptionPlan.PREMIUM,
            held_premium_clause(),
            Subscription.created_at < Order.created_at,
        )
        | exists().where(
            earlier.user_id == Order.user_id,
            earlier.id != Order.id,
            earlier.status == OrderStatus.PAID,
            earlier.premium_days.is_not(None),
            func.coalesce(earlier.paid_at, earlier.created_at) < paid_at,
        )
    ).label("renewal")
    orders = (
        await db.execute(
            select(
                User.name, User.email, Order.premium_days, Order.amount, Order.currency, renewal, PremiumAutopayCharge.first
            )
            .join(User, User.id == Order.user_id)
            .outerjoin(PremiumAutopayCharge, PremiumAutopayCharge.order_id == Order.id)
            .where(Order.status == OrderStatus.PAID, Order.premium_days.is_not(None), paid_at >= start, paid_at < end)
            .order_by(paid_at)
        )
    ).all()
    out = [
        {
            "name": name,
            "email": email,
            # A monthly auto-pay payment (P7) says so; only its first payment is New.
            "plan": period_label(days) if autopay_first is None else "Monthly auto-pay",
            "amount": rupees(amount) if currency == "INR" else f"{currency} {amount}",
            "tag": ("Renewal" if is_renewal else "New") if autopay_first is None else ("New" if autopay_first else "Renewal"),
        }
        for name, email, days, amount, currency, is_renewal, autopay_first in orders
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
        out.append({"name": name, "email": email, "plan": period_label(days), "amount": "Nil", "tag": "Granted"})
    return out
