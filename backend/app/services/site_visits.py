"""Privacy-friendly visitor counting for the daily report.

Each page view posts {path, referrer} (frontend VisitBeacon -> /api/visit ->
POST /api/public/visit). The visitor is identified by
sha256(day | server secret | IP | user agent): unique per day, rotating
daily, irreversible, and no IP is stored. Staff pages are skipped.

TR-01/02 (owner, 30 Dec: "instead of leaving bots out of the report, add a
filter"): every visit is kept and labelled. A browser that names itself a bot
is stored as kind "bot". Bots posing as Chrome run the page's JavaScript and
arrive as "person"; a person-row whose whole day was a single view of /login
or /signup with no referrer is counted as a *likely bot* when reading
(`likely_bot()`), so the filter also works on days recorded before this.
"""

import hashlib
import re
from datetime import date, datetime
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

from typing import Literal

from sqlalchemy import and_, func, not_, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.site_visit import SitePageView, SiteVisitor

IST = ZoneInfo("Asia/Kolkata")
BOT_UA = re.compile(
    r"bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|httpx|axios|go-http|java/|okhttp|facebookexternalhit|whatsapp|telegram|discord|skype",
    re.IGNORECASE,
)
SKIP_PATHS = re.compile(r"^/(admin|instructor|api|_next)(/|$)")
# Ids in paths would make every lesson its own "page"; group them.
UUID_RE = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.IGNORECASE)


# Crawlers that follow lesson links land on the login page and stop there.
LOGIN_PATHS = ("/login", "/signup")

Audience = Literal["people", "bots", "all"]
AUDIENCES: tuple[str, ...] = ("people", "bots", "all")


def today_ist() -> date:
    return datetime.now(IST).date()


def normalize_path(path: str) -> str:
    path = (path or "/").split("?")[0].split("#")[0][:200] or "/"
    return UUID_RE.sub(":id", path) if path.startswith("/") else "/"


def is_bot(user_agent: str | None) -> bool:
    return not user_agent or bool(BOT_UA.search(user_agent))


async def record_visit(
    db: AsyncSession, *, ip: str, user_agent: str, path: str, referrer: str, automated: bool = False
) -> bool:
    path = normalize_path(path)
    if SKIP_PATHS.match(path):
        return False
    kind = "bot" if automated or is_bot(user_agent) else "person"
    day = today_ist()
    secret = get_settings().jwt_secret_key
    visitor = hashlib.sha256(f"{day.isoformat()}|{secret}|{ip}|{user_agent}".encode()).hexdigest()
    ref_host = (urlparse(referrer).hostname or "")[:120] if referrer else ""
    if ref_host.endswith("webmagicinformatica.com"):
        ref_host = ""

    await db.execute(
        insert(SiteVisitor)
        .values(day=day, visitor_hash=visitor, first_path=path, referrer_host=ref_host, page_views=1, kind=kind)
        .on_conflict_do_update(
            index_elements=[SiteVisitor.day, SiteVisitor.visitor_hash],
            # A visitor that shows itself as a bot later in the day counts as a bot for the day.
            set_={
                "page_views": SiteVisitor.page_views + 1,
                **({"kind": "bot"} if kind == "bot" else {}),
            },
        )
    )
    await db.execute(
        insert(SitePageView)
        .values(day=day, path=path, kind=kind, views=1)
        .on_conflict_do_update(
            index_elements=[SitePageView.day, SitePageView.path, SitePageView.kind],
            set_={"views": SitePageView.views + 1},
        )
    )
    await db.commit()
    return True


def likely_bot():
    """A visitor recorded as a person whose whole day was one view of the login
    or sign-up page, arriving from no other site (TR-02). People who log in go
    on to other pages, and people who click "Log in" start on another page."""
    return and_(
        SiteVisitor.kind == "person",
        SiteVisitor.page_views == 1,
        SiteVisitor.first_path.in_(LOGIN_PATHS),
        SiteVisitor.referrer_host == "",
    )


def is_person():
    return and_(SiteVisitor.kind == "person", not_(likely_bot()))


def visitor_filter(audience: str):
    """SiteVisitor rows for People, Bots (named + likely) or All."""
    if audience == "people":
        return is_person()
    if audience == "bots":
        return or_(SiteVisitor.kind == "bot", likely_bot())
    return SiteVisitor.kind.is_not(None)


async def visitor_counts(db: AsyncSession, start: date, end: date) -> dict:
    """Visitors and page views from `start` to `end` (inclusive) split into
    people, named bots and likely bots."""
    person = is_person()
    likely = likely_bot()
    named = SiteVisitor.kind == "bot"
    row = (
        await db.execute(
            select(
                func.count().filter(person),
                func.coalesce(func.sum(SiteVisitor.page_views).filter(person), 0),
                func.count().filter(named),
                func.coalesce(func.sum(SiteVisitor.page_views).filter(named), 0),
                func.count().filter(likely),
            ).where(SiteVisitor.day >= start, SiteVisitor.day <= end)
        )
    ).one()
    people, people_views, named_bots, named_views, likely_bots = (int(x or 0) for x in row)
    return {
        "people": people,
        "people_page_views": people_views,
        "named_bots": named_bots,
        "likely_bots": likely_bots,
        "bots": named_bots + likely_bots,
        "bot_page_views": named_views + likely_bots,
    }


async def daily_counts(db: AsyncSession, start: date, end: date) -> list[dict]:
    """Per day (oldest first, every day in the range): people, bots, and their page views."""
    person = is_person()
    bot = or_(SiteVisitor.kind == "bot", likely_bot())
    rows = (
        await db.execute(
            select(
                SiteVisitor.day,
                func.count().filter(person),
                func.coalesce(func.sum(SiteVisitor.page_views).filter(person), 0),
                func.count().filter(bot),
                func.coalesce(func.sum(SiteVisitor.page_views).filter(bot), 0),
            )
            .where(SiteVisitor.day >= start, SiteVisitor.day <= end)
            .group_by(SiteVisitor.day)
        )
    ).all()
    by_day = {r[0]: r for r in rows}
    out = []
    d = start
    while d <= end:
        r = by_day.get(d)
        out.append(
            {
                "day": d,
                "people": int(r[1]) if r else 0,
                "people_page_views": int(r[2]) if r else 0,
                "bots": int(r[3]) if r else 0,
                "bot_page_views": int(r[4]) if r else 0,
            }
        )
        d = date.fromordinal(d.toordinal() + 1)
    return out


async def top_pages(db: AsyncSession, start: date, end: date, audience: str, limit: int = 10) -> list[tuple[str, int]]:
    """Most viewed pages for People, Bots or All. A likely bot's single view is
    moved from the person count to the bot count for its page."""
    stored = dict(
        (
            await db.execute(
                select(SitePageView.path, func.sum(SitePageView.views))
                .where(
                    SitePageView.day >= start,
                    SitePageView.day <= end,
                    *([SitePageView.kind == ("person" if audience == "people" else "bot")] if audience != "all" else []),
                )
                .group_by(SitePageView.path)
            )
        ).all()
    )
    counts = {p: int(v) for p, v in stored.items()}
    if audience != "all":
        likely = dict(
            (
                await db.execute(
                    select(SiteVisitor.first_path, func.count())
                    .where(SiteVisitor.day >= start, SiteVisitor.day <= end, likely_bot())
                    .group_by(SiteVisitor.first_path)
                )
            ).all()
        )
        sign = -1 if audience == "people" else 1
        for path, n in likely.items():
            counts[path] = counts.get(path, 0) + sign * int(n)
    ranked = sorted(((p, v) for p, v in counts.items() if v > 0), key=lambda pv: (-pv[1], pv[0]))
    return ranked[:limit]


async def landing_pages(db: AsyncSession, start: date, end: date, audience: str, limit: int = 10) -> list[tuple[str, int]]:
    rows = (
        await db.execute(
            select(SiteVisitor.first_path, func.count())
            .where(SiteVisitor.day >= start, SiteVisitor.day <= end, visitor_filter(audience))
            .group_by(SiteVisitor.first_path)
            .order_by(func.count().desc(), SiteVisitor.first_path)
            .limit(limit)
        )
    ).all()
    return [(p, int(n)) for p, n in rows]


async def referrers(db: AsyncSession, start: date, end: date, audience: str, limit: int = 10) -> list[tuple[str, int]]:
    rows = (
        await db.execute(
            select(SiteVisitor.referrer_host, func.count())
            .where(
                SiteVisitor.day >= start,
                SiteVisitor.day <= end,
                SiteVisitor.referrer_host != "",
                visitor_filter(audience),
            )
            .group_by(SiteVisitor.referrer_host)
            .order_by(func.count().desc(), SiteVisitor.referrer_host)
            .limit(limit)
        )
    ).all()
    return [(h, int(n)) for h, n in rows]
