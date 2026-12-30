"""Admin › Website traffic (TR-03): visitors per day, top pages, landing pages
and referrers, filtered to People, Bots or All (app.services.site_visits)."""

from datetime import date, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.user import Role, User
from app.services import site_visits as sv

router = APIRouter(prefix="/api/admin", tags=["admin-traffic"])

RangeKey = Literal["7d", "30d", "90d", "custom"]
_DAYS = {"7d": 7, "30d": 30, "90d": 90}
MAX_DAYS = 366


class TrafficDay(BaseModel):
    day: date
    people: int
    people_page_views: int
    bots: int
    bot_page_views: int


class TrafficTotals(BaseModel):
    people: int
    people_page_views: int
    named_bots: int
    likely_bots: int
    bots: int
    bot_page_views: int


class TrafficRow(BaseModel):
    label: str
    count: int


class TrafficSummary(BaseModel):
    start: date
    end: date
    audience: Literal["people", "bots", "all"]
    totals: TrafficTotals
    previous: TrafficTotals
    days: list[TrafficDay]
    top_pages: list[TrafficRow]
    landing_pages: list[TrafficRow]
    referrers: list[TrafficRow]


def _rows(pairs: list[tuple[str, int]]) -> list[TrafficRow]:
    return [TrafficRow(label=label or "/", count=count) for label, count in pairs]


@router.get("/traffic", response_model=TrafficSummary)
async def admin_traffic(
    range: RangeKey = Query(default="7d"),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    audience: Literal["people", "bots", "all"] = Query(default="people"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> TrafficSummary:
    today = sv.today_ist()
    if range == "custom":
        if start_date is None or end_date is None:
            raise HTTPException(status_code=422, detail="Choose a start and an end date.")
        start, end = min(start_date, end_date), max(start_date, end_date)
        end = min(end, today)
        start = min(start, end)
        if (end - start).days + 1 > MAX_DAYS:
            start = end - timedelta(days=MAX_DAYS - 1)
    else:
        end = today
        start = end - timedelta(days=_DAYS[range] - 1)
    length = (end - start).days + 1
    prev_end = start - timedelta(days=1)
    prev_start = prev_end - timedelta(days=length - 1)

    return TrafficSummary(
        start=start,
        end=end,
        audience=audience,
        totals=TrafficTotals(**await sv.visitor_counts(db, start, end)),
        previous=TrafficTotals(**await sv.visitor_counts(db, prev_start, prev_end)),
        days=[TrafficDay(**d) for d in await sv.daily_counts(db, start, end)],
        top_pages=_rows(await sv.top_pages(db, start, end, audience)),
        landing_pages=_rows(await sv.landing_pages(db, start, end, audience)),
        referrers=_rows(await sv.referrers(db, start, end, audience)),
    )
