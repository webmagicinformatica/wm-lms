from datetime import date, datetime, timezone

from sqlalchemy import Date, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SiteVisitor(Base):
    """One row per visitor per day (India time) -- the daily report's
    "visitors". The id is a one-way hash of (day, server secret, IP, browser)
    that changes every day: no IP address is stored and a visitor can't be
    followed from one day to the next."""

    __tablename__ = "site_visitors"

    day: Mapped[date] = mapped_column(Date, primary_key=True)
    visitor_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    first_path: Mapped[str] = mapped_column(String(200), default="/")
    referrer_host: Mapped[str] = mapped_column(String(120), default="")
    page_views: Mapped[int] = mapped_column(Integer, default=1)
    # "person" or "bot" (a browser that names itself a bot, TR-01). "Likely
    # bot" is worked out when reading (services/site_visits.py, TR-02).
    kind: Mapped[str] = mapped_column(String(10), default="person", server_default="person")
    first_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class SitePageView(Base):
    """Page views per page per day (India time) and kind ("person" or "bot"),
    for "top pages"."""

    __tablename__ = "site_page_views"

    day: Mapped[date] = mapped_column(Date, primary_key=True)
    path: Mapped[str] = mapped_column(String(200), primary_key=True)
    kind: Mapped[str] = mapped_column(String(10), primary_key=True, default="person", server_default="person")
    views: Mapped[int] = mapped_column(Integer, default=0)
