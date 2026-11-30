"""Premium funnel (P6-03): visitors -> sign-ups -> readiness checks ->
Get Premium clicks -> paid passes, for the last 7/30/90 India days, plus a
per-source table built from the links' from= tags.

Where each step comes from:
- Visitors: `site_visitors` (one row per visitor per India day, hashed).
- Sign-ups: learner accounts created (`users.created_at`, role STUDENT).
- Readiness checks: people who started a free readiness check
  (`mock_readiness_attempts.started_at`), and those of them who finished it.
- Get Premium clicks: `premium_clicks` (first-party beacon); people =
  distinct signed-in users + distinct anonymous ids.
- Paid passes: PAID orders with `premium_days` and an amount above zero.

A paid pass is credited to the source of the buyer's last tracked click in
the 30 days before payment (clicks are stored per signed-in user, so a
click made before signing in can't be linked to the buyer; those passes
show as "No tracked click").
"""

import hashlib
import re
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import String, cast, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.mock_test import MockReadinessAttempt
from app.models.order import Order, OrderStatus
from app.models.premium_click import PremiumClick
from app.models.site_visit import SiteVisitor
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
    "expiry-email", "premium-page", "login",
}
KNOWN_PREFIXES = ("mock-result-", "mock-email-", "mock-")
_TAG = re.compile(r"^[a-z0-9][a-z0-9-]{0,47}$")

SOURCE_LABELS = {
    "home": "Homepage",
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
    value = part / whole * 100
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


def window(days: int) -> tuple[date, date, datetime]:
    days = days if days in RANGES else 30
    today = datetime.now(IST).date()
    start_day = today - timedelta(days=days - 1)
    return start_day, today, datetime.combine(start_day, time.min, tzinfo=IST)


async def build_funnel(db: AsyncSession, days: int) -> dict:
    days = days if days in RANGES else 30
    start_day, end_day, start_dt = window(days)

    visitors = await db.scalar(select(func.count()).select_from(SiteVisitor).where(SiteVisitor.day >= start_day)) or 0
    signups = await db.scalar(
        select(func.count(User.id)).where(User.created_at >= start_dt, User.role == Role.STUDENT)
    ) or 0
    started, finished = (
        await db.execute(
            select(
                func.count(func.distinct(MockReadinessAttempt.user_id)),
                func.count(func.distinct(MockReadinessAttempt.user_id)).filter(
                    MockReadinessAttempt.submitted_at.is_not(None)
                ),
            ).where(MockReadinessAttempt.started_at >= start_dt)
        )
    ).one()
    person = func.coalesce(cast(PremiumClick.user_id, String), PremiumClick.anon_hash)
    clicks_total, click_people = (
        await db.execute(
            select(func.count(PremiumClick.id), func.count(func.distinct(person))).where(
                PremiumClick.created_at >= start_dt
            )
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

    unattributed = 0
    for uid, paid_at in paid_orders:
        credited = None
        for created, src in clicks_by_user.get(uid, []):
            if paid_at - timedelta(days=ATTRIBUTION_DAYS) <= created <= paid_at:
                credited = src
        if credited is None:
            unattributed += 1
            continue
        row = sources.setdefault(
            credited,
            {"source": credited, "label": source_label(credited), "clicks": 0, "people": 0, "signed_in": 0, "paid": 0},
        )
        row["paid"] += 1

    source_list = sorted(sources.values(), key=lambda r: (-r["paid"], -r["people"], r["source"]))
    for row in source_list:
        row["conversion_percent"] = _rate(row["paid"], row["people"])

    paid = len(paid_orders)
    raw_steps = [
        ("visitors", "Visitors", int(visitors), "Unique visitors per day, added up"),
        ("signups", "Sign-ups", int(signups), "New learner accounts"),
        ("readiness_started", "Readiness checks started", int(started), "People who started a free readiness check"),
        ("readiness_finished", "Readiness checks finished", int(finished), "Of those, people who submitted it"),
        ("premium_clicks", "Get Premium clicks", int(click_people), f"People who clicked ({int(clicks_total)} clicks)"),
        ("paid", "Paid passes", paid, "Premium passes bought"),
    ]
    steps = []
    counts = {key: count for key, _, count, _ in raw_steps}
    top = raw_steps[0][2]
    for key, label, count, hint in raw_steps:
        base = COMPARED_TO.get(key)
        steps.append(
            {
                "key": key,
                "label": label,
                "count": count,
                "hint": hint,
                "compared_to": COMPARED_PHRASES[base] if base else None,
                "step_percent": _rate(count, counts[base]) if base else None,
                "overall_percent": _rate(count, top) if key != "visitors" else None,
            }
        )

    return {
        "days": days,
        "start_date": start_day.isoformat(),
        "end_date": end_day.isoformat(),
        "steps": steps,
        "clicks_total": int(clicks_total),
        "sources": source_list,
        "unattributed_paid": unattributed,
        "attribution_days": ATTRIBUTION_DAYS,
    }
