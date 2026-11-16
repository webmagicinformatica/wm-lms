"""Privacy-friendly visitor counting for the daily report.

Each page view posts {path, referrer} (frontend VisitBeacon -> /api/visit ->
POST /api/public/visit). The visitor is identified by
sha256(day | server secret | IP | user agent): unique per day, rotating
daily, irreversible, and no IP is stored. Bots and staff pages are skipped.
"""

import hashlib
import re
from datetime import date, datetime
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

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


def today_ist() -> date:
    return datetime.now(IST).date()


def normalize_path(path: str) -> str:
    path = (path or "/").split("?")[0].split("#")[0][:200] or "/"
    return UUID_RE.sub(":id", path) if path.startswith("/") else "/"


def is_bot(user_agent: str | None) -> bool:
    return not user_agent or bool(BOT_UA.search(user_agent))


async def record_visit(db: AsyncSession, *, ip: str, user_agent: str, path: str, referrer: str) -> bool:
    path = normalize_path(path)
    if is_bot(user_agent) or SKIP_PATHS.match(path):
        return False
    day = today_ist()
    secret = get_settings().jwt_secret_key
    visitor = hashlib.sha256(f"{day.isoformat()}|{secret}|{ip}|{user_agent}".encode()).hexdigest()
    ref_host = (urlparse(referrer).hostname or "")[:120] if referrer else ""
    if ref_host.endswith("webmagicinformatica.com"):
        ref_host = ""

    await db.execute(
        insert(SiteVisitor)
        .values(day=day, visitor_hash=visitor, first_path=path, referrer_host=ref_host, page_views=1)
        .on_conflict_do_update(
            index_elements=[SiteVisitor.day, SiteVisitor.visitor_hash],
            set_={"page_views": SiteVisitor.page_views + 1},
        )
    )
    await db.execute(
        insert(SitePageView)
        .values(day=day, path=path, views=1)
        .on_conflict_do_update(
            index_elements=[SitePageView.day, SitePageView.path],
            set_={"views": SitePageView.views + 1},
        )
    )
    await db.commit()
    return True
