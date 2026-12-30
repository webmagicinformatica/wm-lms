"""TR-01..04: every visit is kept and labelled; the People / Bots / All filter
splits visitors, page views, top pages, landing pages and referrers; a person
row that only opened /login once with no referrer counts as a likely bot.

Needs a disposable, migrated database (never the real one); skipped when
TEST_DATABASE_URL isn't set. Uses a day far in the past so real rows can't mix in.
"""

import asyncio
import os
from datetime import date

import pytest

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

DAY = date(2001, 1, 2)
CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"


def run(coro_fn):
    async def wrapper():
        from app.database import engine

        try:
            await coro_fn()
        finally:
            await engine.dispose()

    asyncio.run(wrapper())


async def _visit(db, monkeypatch, ip, ua, path, referrer="", automated=False):
    from app.services import site_visits

    monkeypatch.setattr(site_visits, "today_ist", lambda: DAY)
    return await site_visits.record_visit(db, ip=ip, user_agent=ua, path=path, referrer=referrer, automated=automated)


async def _clean(db):
    from sqlalchemy import delete

    from app.models.site_visit import SitePageView, SiteVisitor

    await db.execute(delete(SiteVisitor).where(SiteVisitor.day == DAY))
    await db.execute(delete(SitePageView).where(SitePageView.day == DAY))
    await db.commit()


async def _seed(db, monkeypatch):
    await _clean(db)
    # Person A: lands on the homepage from Google, then two more pages.
    await _visit(db, monkeypatch, "1.1.1.1", CHROME, "/", "https://www.google.com/")
    await _visit(db, monkeypatch, "1.1.1.1", CHROME, "/courses")
    await _visit(db, monkeypatch, "1.1.1.1", CHROME, "/login")
    # Person B: opens /login and goes on to log in.
    await _visit(db, monkeypatch, "2.2.2.2", CHROME, "/login")
    await _visit(db, monkeypatch, "2.2.2.2", CHROME, "/student")
    # Likely bots: posing as Chrome, one look at /login, nothing else.
    for i in range(3):
        await _visit(db, monkeypatch, f"9.9.9.{i}", CHROME, "/login")
    # Named bot, and a browser driven by automation.
    await _visit(db, monkeypatch, "8.8.8.8", GOOGLEBOT, "/courses")
    await _visit(db, monkeypatch, "7.7.7.7", CHROME, "/premium", automated=True)
    # Staff pages are never counted.
    assert await _visit(db, monkeypatch, "1.1.1.1", CHROME, "/admin/users") is False


def test_counts_split_people_and_bots(monkeypatch):
    async def go():
        from app.database import AsyncSessionLocal
        from app.services import site_visits as sv

        async with AsyncSessionLocal() as db:
            await _seed(db, monkeypatch)
            c = await sv.visitor_counts(db, DAY, DAY)
            assert c["people"] == 2 and c["people_page_views"] == 5
            assert c["named_bots"] == 2 and c["likely_bots"] == 3 and c["bots"] == 5
            assert c["bot_page_views"] == 5
            [d] = await sv.daily_counts(db, DAY, DAY)
            assert (d["people"], d["bots"], d["people_page_views"], d["bot_page_views"]) == (2, 5, 5, 5)
            await _clean(db)

    run(go)


def test_filters_pages_landings_and_referrers(monkeypatch):
    async def go():
        from app.database import AsyncSessionLocal
        from app.services import site_visits as sv

        async with AsyncSessionLocal() as db:
            await _seed(db, monkeypatch)
            people = dict(await sv.top_pages(db, DAY, DAY, "people"))
            assert people == {"/login": 2, "/": 1, "/courses": 1, "/student": 1}
            bots = dict(await sv.top_pages(db, DAY, DAY, "bots"))
            assert bots == {"/login": 3, "/courses": 1, "/premium": 1}
            everyone = dict(await sv.top_pages(db, DAY, DAY, "all"))
            assert everyone["/login"] == 5 and everyone["/courses"] == 2
            assert dict(await sv.landing_pages(db, DAY, DAY, "people")) == {"/": 1, "/login": 1}
            assert dict(await sv.landing_pages(db, DAY, DAY, "bots")) == {"/login": 3, "/courses": 1, "/premium": 1}
            assert await sv.referrers(db, DAY, DAY, "people") == [("www.google.com", 1)]
            assert await sv.referrers(db, DAY, DAY, "bots") == []
            await _clean(db)

    run(go)


def test_daily_report_counts_people(monkeypatch):
    async def go():
        from app.database import AsyncSessionLocal
        from app.services.daily_report import collect

        async with AsyncSessionLocal() as db:
            await _seed(db, monkeypatch)
            stats = await collect(db, DAY)
            assert (stats.visitors, stats.page_views, stats.bot_visitors) == (2, 5, 5)
            await _clean(db)

    run(go)


def test_visitor_that_turns_automated_becomes_a_bot(monkeypatch):
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.site_visit import SiteVisitor

        async with AsyncSessionLocal() as db:
            await _clean(db)
            await _visit(db, monkeypatch, "6.6.6.6", CHROME, "/")
            await _visit(db, monkeypatch, "6.6.6.6", CHROME, "/courses", automated=True)
            await _visit(db, monkeypatch, "6.6.6.6", CHROME, "/blog")
            row = await db.scalar(select(SiteVisitor).where(SiteVisitor.day == DAY))
            assert (row.kind, row.page_views) == ("bot", 3)
            await _clean(db)

    run(go)
