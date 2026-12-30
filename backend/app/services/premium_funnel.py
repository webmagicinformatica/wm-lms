"""Premium funnel (P6-03): visitors -> sign-ups -> readiness checks ->
Get Premium clicks -> paid passes, for the last 7/30/90 India days, plus a
per-source table built from the links' from= tags.

Where each step comes from, and how it is counted so the percentages
compare like with like:
- Visitors: `site_visitors`, one row per visitor per India day (the visitor
  hash changes daily), so this is "visitor-days": one person on 30 days
  counts 30 times.
- Sign-ups: learner accounts created (`users.created_at`, role STUDENT).
- Readiness checks: of those new sign-ups, people who started a free
  readiness check (`mock_readiness_attempts.started_at`) in the window, and
  those of them who submitted it. Both are subsets of the step above.
- Get Premium clicks: `premium_clicks` (first-party beacon), counted like
  visitors: distinct (India day, person), person = signed-in user or
  anonymous id. Compared with visitors, not with the step above (anyone can
  click). The hint gives distinct people and raw clicks.
- Paid: distinct buyers of a pass (PAID orders with `premium_days` and an
  amount above zero); the hint splits passes into new and renewals. Its %
  is buyers with a tracked click / distinct people who clicked. Buyers who
  never clicked (renewals, links from elsewhere) are not a subset of the
  clickers, so the % is capped at 100 and the step is flagged. Monthly
  auto-pay payments (P7) write a PAID order each, so they count here too;
  the hint and `autopay` add auto-pay starts, renewals and cancellations.

A buyer is credited to the source of their last tracked click in the 30
days before payment (clicks are stored per signed-in user, so a click made
before signing in can't be linked to the buyer; they show as "No tracked
click").
"""

import hashlib
import re
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import Date, String, cast, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.mock_test import MockReadinessAttempt
from app.models.order import Order, OrderStatus
from app.models.premium_click import PremiumClick
from app.models.site_visit import SiteVisitor
from app.services.site_visits import is_person
from app.models.user import Role, User

IST = ZoneInfo("Asia/Kolkata")
RANGES = (7, 30, 90)
ATTRIBUTION_DAYS = 30

# from= tags used by the site's links and emails. Anything else is "other",
# so made-up values can't flood the table.
KNOWN_SOURCES = {
    "home", "nav", "nav-mega", "nav-mobile", "profile-menu", "sidebar", "sidebar-nav", "sidebar-card", "dashboard",
    "dashboard-career", "course-jobs", "course-complete", "course-career", "cv-builder", "job-readiness",
    "job-match", "jobs-locked", "career-locked", "lesson", "lesson-ai", "lesson-jobs", "mock-catalog",
    "expiry-email", "autopay-email", "profile-premium", "premium-page", "login",
    "course-buy-dialog", "course-premium", "course-renew", "home-premium",
}
KNOWN_PREFIXES = ("mock-result-", "mock-email-", "mock-")
_TAG = re.compile(r"^[a-z0-9][a-z0-9-]{0,47}$")

SOURCE_LABELS = {
    "home": "Homepage",
    "home-premium": "Homepage Premium section",
    "course-buy-dialog": "Course page: pop-up before buying",
    "course-premium": "Course page: Premium option",
    "course-renew": "Course page: renew to continue",
    "nav": "Header link",
    "nav-mega": "Learn menu",
    "nav-mobile": "Phone menu",
    "profile-menu": "Account menu",
    "sidebar": "Learner sidebar (upgrade link)",
    "sidebar-nav": "Learner sidebar (Premium item)",
    "sidebar-card": "Learner sidebar card",
    "dashboard": "Dashboard",
    "dashboard-career": "Dashboard career card",
    "course-jobs": "Course page jobs teaser",
    "course-complete": "Course completed",
    "course-career": "Course careers tab",
    "cv-builder": "CV builder",
    "job-readiness": "Job \"Am I eligible?\"",
    "job-match": "Job match card",
    "jobs-locked": "Jobs (locked)",
    "career-locked": "Career page (locked)",
    "lesson": "Lesson",
    "lesson-ai": "Lesson AI assistant",
    "lesson-jobs": "Lesson careers tab",
    "mock-catalog": "Mock tests page",
    "expiry-email": "Pass expiry email",
    "autopay-email": "Auto-pay email (payment failed / cancelled)",
    "profile-premium": "My Profile Premium card",
    "premium-page": "Premium page (no tag)",
    "login": "Log in to get Premium",
    "other": "Other / untagged",
}


def normalize_source(raw: str | None) -> str:
    tag = (raw or "").strip().lower()[:48]
    if not _TAG.match(tag):
        return "other"
    if tag in KNOWN_SOURCES:
        return tag
    if any(tag.startswith(p) and len(tag) > len(p) for p in KNOWN_PREFIXES):
        return tag
    return "other"


def source_label(source: str) -> str:
    if source in SOURCE_LABELS:
        return SOURCE_LABELS[source]
    for prefix, label in (
        ("mock-result-", "Mock result"),
        ("mock-email-", "Readiness email"),
        ("mock-", "Mock test"),
    ):
        if source.startswith(prefix):
            return f"{label}: {source[len(prefix):]}"
    return source


def anon_hash(anon_id: str) -> str:
    secret = get_settings().jwt_secret_key
    return hashlib.sha256(f"premium-click|{secret}|{anon_id}".encode("utf-8")).hexdigest()


def _rate(part: int, whole: int) -> float | None:
    if not whole:
        return None
    # Capped: a few steps aren't strict subsets of their base (flagged in
    # the step's `subset`), and "over 100%" would only mislead.
    value = min(part / whole * 100, 100.0)
    # Small rates (e.g. 1 pass in 2,400 visitors) keep two decimals.
    return round(value, 2) if 0 < value < 1 else round(value, 1)


# Which earlier step each step's conversion is measured against. Not always
# the one just above: anyone (signed in or not) can click Get Premium, so
# clicks are compared with visitors, and paid passes with clicks.
COMPARED_TO = {
    "signups": "visitors",
    "readiness_started": "signups",
    "readiness_finished": "readiness_started",
    "premium_clicks": "visitors",
    "paid": "premium_clicks",
}
# How the base step reads in "↓ 2.6% of <phrase>".
COMPARED_PHRASES = {
    "visitors": "visitors",
    "signups": "sign-ups",
    "readiness_started": "those who started",
    "premium_clicks": "people who clicked Get Premium",
}
# Steps whose count is not always a subset of their base step.
NOT_SUBSET = {"premium_clicks", "paid"}


def window(days: int) -> tuple[date, date, datetime]:
    days = days if days in RANGES else 30
    today = datetime.now(IST).date()
    start_day = today - timedelta(days=days - 1)
    return start_day, today, datetime.combine(start_day, time.min, tzinfo=IST)


async def build_funnel(db: AsyncSession, days: int) -> dict:
    days = days if days in RANGES else 30
    start_day, end_day, start_dt = window(days)

    # People only (TR-04): bots that name themselves or only open the login page aren't visitors.
    visitors = await db.scalar(
        select(func.count()).select_from(SiteVisitor).where(SiteVisitor.day >= start_day, is_person())
    ) or 0
    signups = await db.scalar(
        select(func.count(User.id)).where(User.created_at >= start_dt, User.role == Role.STUDENT)
    ) or 0
    # Only new sign-ups, so both readiness steps are subsets of Sign-ups.
    started, finished = (
        await db.execute(
            select(
                func.count(func.distinct(MockReadinessAttempt.user_id)),
                func.count(func.distinct(MockReadinessAttempt.user_id)).filter(
                    MockReadinessAttempt.submitted_at.is_not(None)
                ),
            )
            .join(User, User.id == MockReadinessAttempt.user_id)
            .where(
                MockReadinessAttempt.started_at >= start_dt,
                User.created_at >= start_dt,
                User.role == Role.STUDENT,
            )
        )
    ).one()
    person = func.coalesce(cast(PremiumClick.user_id, String), PremiumClick.anon_hash)
    # India day of each click, so clicks count per person per day like visitors.
    click_day = cast(func.timezone("Asia/Kolkata", PremiumClick.created_at), Date)
    clicks_total, click_people, click_person_days = (
        await db.execute(
            select(
                func.count(PremiumClick.id),
                func.count(func.distinct(person)),
                func.count(func.distinct(func.concat(cast(click_day, String), "|", person))),
            ).where(PremiumClick.created_at >= start_dt)
        )
    ).one()

    paid_orders = (
        await db.execute(
            select(Order.user_id, Order.paid_at).where(
                Order.premium_days.is_not(None),
                Order.status == OrderStatus.PAID,
                Order.amount > 0,
                Order.paid_at >= start_dt,
            )
        )
    ).all()

    # Per source: clicks, people, and passes credited by last click.
    source_rows = (
        await db.execute(
            select(
                PremiumClick.source,
                func.count(PremiumClick.id),
                func.count(func.distinct(person)),
                func.count(func.distinct(PremiumClick.user_id)),
            )
            .where(PremiumClick.created_at >= start_dt)
            .group_by(PremiumClick.source)
        )
    ).all()
    sources: dict[str, dict] = {
        src: {"source": src, "label": source_label(src), "clicks": int(c), "people": int(p), "signed_in": int(s), "paid": 0}
        for src, c, p, s in source_rows
    }
    buyers_by_source: dict[str, set] = {}

    buyer_ids = {uid for uid, _ in paid_orders}
    clicks_by_user: dict = {}
    if buyer_ids:
        earliest = start_dt - timedelta(days=ATTRIBUTION_DAYS)
        for uid, src, created in (
            await db.execute(
                select(PremiumClick.user_id, PremiumClick.source, PremiumClick.created_at)
                .where(PremiumClick.user_id.in_(buyer_ids), PremiumClick.created_at >= earliest)
                .order_by(PremiumClick.created_at)
            )
        ).all():
            clicks_by_user.setdefault(uid, []).append((created, src))

    # New pass or renewal: a renewal is a pass bought by someone who had
    # already paid for one before.
    first_paid: dict = {}
    if buyer_ids:
        first_paid = dict(
            (
                await db.execute(
                    select(Order.user_id, func.min(Order.paid_at))
                    .where(
                        Order.user_id.in_(buyer_ids),
                        Order.premium_days.is_not(None),
                        Order.status == OrderStatus.PAID,
                        Order.amount > 0,
                    )
                    .group_by(Order.user_id)
                )
            ).all()
        )
    renewals = sum(1 for uid, paid_at in paid_orders if first_paid.get(uid) is not None and paid_at > first_paid[uid])

    unattributed_buyers: set = set()
    attributed_buyers: set = set()
    for uid, paid_at in paid_orders:
        credited = None
        for created, src in clicks_by_user.get(uid, []):
            if paid_at - timedelta(days=ATTRIBUTION_DAYS) <= created <= paid_at:
                credited = src
        if credited is None:
            unattributed_buyers.add(uid)
            continue
        attributed_buyers.add(uid)
        sources.setdefault(
            credited,
            {"source": credited, "label": source_label(credited), "clicks": 0, "people": 0, "signed_in": 0, "paid": 0},
        )
        buyers_by_source.setdefault(credited, set()).add(uid)
    # A buyer credited on one pass isn't also "no tracked click" for another.
    unattributed_buyers -= attributed_buyers
    for src, buyers in buyers_by_source.items():
        sources[src]["paid"] = len(buyers)

    source_list = sorted(sources.values(), key=lambda r: (-r["paid"], -r["people"], r["source"]))
    for row in source_list:
        row["conversion_percent"] = _rate(row["paid"], row["people"])

    from app.services.premium_autopay import autopay_counts_between

    autopay = await autopay_counts_between(db, start_dt, datetime.now(IST) + timedelta(minutes=1))
    autopay_hint = (
        f". Monthly auto-pay: {autopay['started']} started, {autopay['renewed']} renewed, "
        f"{autopay['cancelled']} cancelled"
        if any(autopay.values())
        else ""
    )
    passes = len(paid_orders)
    buyers = len(buyer_ids)
    new_passes = passes - renewals
    pass_split = f"{passes} {'pass' if passes == 1 else 'passes'}: {new_passes} new, {renewals} renewal{'s' if renewals != 1 else ''}"
    raw_steps = [
        ("visitors", "Visitors", int(visitors), "Unique visitors per day, added up"),
        ("signups", "Sign-ups", int(signups), "New learner accounts"),
        ("readiness_started", "Readiness checks started", int(started), "New learners who started a free readiness check"),
        ("readiness_finished", "Readiness checks finished", int(finished), "Of those, people who submitted it"),
        (
            "premium_clicks",
            "Get Premium clicks",
            int(click_person_days),
            f"Clickers per day, added up like visitors: {int(click_people)} "
            f"{'person' if int(click_people) == 1 else 'people'} / {int(clicks_total)} "
            f"click{'s' if int(clicks_total) != 1 else ''}. Anyone can click, signed in or not",
        ),
        (
            "paid",
            "Paid",
            buyers,
            f"People who bought a pass ({pass_split}). Not all of them clicked Get Premium first{autopay_hint}",
        ),
    ]
    steps = []
    counts = {key: count for key, _, count, _ in raw_steps}
    order = [key for key, _, _, _ in raw_steps]
    top = raw_steps[0][2]
    for index, (key, label, count, hint) in enumerate(raw_steps):
        base = COMPARED_TO.get(key)
        if key == "paid":
            # Buyers who had a tracked click / people who clicked.
            step_percent = _rate(len(attributed_buyers), int(click_people))
        else:
            step_percent = _rate(count, counts[base]) if base else None
        steps.append(
            {
                "key": key,
                "label": label,
                "count": count,
                "hint": hint,
                "compared_to": COMPARED_PHRASES[base] if base else None,
                # The base is the step just above (else the UI says which).
                "adjacent": bool(base) and order[index - 1] == base,
                # False when this step can include people outside its base.
                "subset": key not in NOT_SUBSET,
                "step_percent": step_percent,
                "overall_percent": _rate(count, top) if key != "visitors" else None,
            }
        )

    return {
        "days": days,
        "start_date": start_day.isoformat(),
        "end_date": end_day.isoformat(),
        "steps": steps,
        "clicks_total": int(clicks_total),
        "click_people": int(click_people),
        "passes": passes,
        "renewals": renewals,
        "autopay": autopay,
        "sources": source_list,
        "unattributed_paid": len(unattributed_buyers),
        "attribution_days": ATTRIBUTION_DAYS,
    }
