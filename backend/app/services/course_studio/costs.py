"""What an AI call costs in rupees, and the course studio's spend stops.

The Azure credit renews on `billing_day` of each month; the owner thinks in
India time, so both the daily stop and the billing period use IST days.
Prices are USD per 1M tokens: {"in", "cached_in", "out"}. Providers count
cached tokens inside the input tokens, so only the rest pay the full price.
"""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course_studio import DEFAULT_PRICES, AIUsageLog, CourseStudioSettings

IST = ZoneInfo("Asia/Kolkata")

# The biggest single main-model step (prompt + output budget), used to decide
# whether a paused job has room to go on.
TYPICAL_INPUT_TOKENS = 8000


def model_price(prices: dict | None, model: str, main_model: str) -> dict:
    """The price row for a model; unknown models are charged like the main
    model (never free), then like the built-in default for it."""
    prices = prices or {}
    row = prices.get(model) or prices.get(main_model) or DEFAULT_PRICES.get(model) or DEFAULT_PRICES["gpt-5-5"]
    return {k: float(row.get(k, 0) or 0) for k in ("in", "cached_in", "out")}


def cost_inr(
    *, model: str, input_tokens: int, cached_tokens: int, output_tokens: int,
    prices: dict | None, main_model: str, usd_inr: float,
) -> Decimal:
    """(uncached_in × in + cached × cached_in + out × out) / 1e6 × usd_inr."""
    p = model_price(prices, model, main_model)
    cached = max(0, min(cached_tokens or 0, input_tokens or 0))
    uncached = max(0, (input_tokens or 0) - cached)
    usd = (uncached * p["in"] + cached * p["cached_in"] + (output_tokens or 0) * p["out"]) / 1_000_000
    return Decimal(str(round(usd * float(usd_inr), 4)))


def call_cost(s: CourseStudioSettings, model: str, input_tokens: int, cached_tokens: int, output_tokens: int) -> Decimal:
    return cost_inr(
        model=model, input_tokens=input_tokens, cached_tokens=cached_tokens, output_tokens=output_tokens,
        prices=s.prices, main_model=s.main_model, usd_inr=float(s.usd_inr),
    )


def estimate_tokens(text: str) -> int:
    """Generous token count for a prompt (~3 characters a token)."""
    return len(text) // 3 + 50


def _ist(now: datetime) -> datetime:
    return now.astimezone(IST)


def day_bounds(now: datetime) -> tuple[datetime, datetime]:
    """The IST calendar day `now` falls in, as aware datetimes."""
    d = _ist(now).date()
    start = datetime.combine(d, time.min, tzinfo=IST)
    return start, start + timedelta(days=1)


def _shift_month(year: int, month: int, by: int) -> tuple[int, int]:
    m = year * 12 + (month - 1) + by
    return m // 12, m % 12 + 1


def period_bounds(now: datetime, billing_day: int) -> tuple[datetime, datetime]:
    """The billing period `now` falls in: from `billing_day` 00:00 IST of one
    month to the same day of the next (billing_day 10: 9 Jan 23:00 IST is in
    the period 10 Dec → 10 Jan). billing_day is clamped to 1..28."""
    day = min(max(int(billing_day or 1), 1), 28)
    local = _ist(now)
    y, m = local.year, local.month
    if local.day < day:
        y, m = _shift_month(y, m, -1)
    start = datetime.combine(date(y, m, day), time.min, tzinfo=IST)
    ny, nm = _shift_month(y, m, 1)
    return start, datetime.combine(date(ny, nm, day), time.min, tzinfo=IST)


async def spent_between(db: AsyncSession, start: datetime, end: datetime) -> Decimal:
    total = await db.scalar(
        select(func.coalesce(func.sum(AIUsageLog.cost_inr), 0)).where(
            AIUsageLog.created_at >= start, AIUsageLog.created_at < end
        )
    )
    return Decimal(str(total or 0))


@dataclass
class Spend:
    today: Decimal
    period: Decimal
    period_start: datetime
    period_end: datetime


async def current_spend(db: AsyncSession, s: CourseStudioSettings, now: datetime) -> Spend:
    d0, d1 = day_bounds(now)
    p0, p1 = period_bounds(now, s.billing_day)
    return Spend(await spent_between(db, d0, d1), await spent_between(db, p0, p1), p0, p1)


def _rupees(v: Decimal) -> str:
    return f"₹{float(v):,.0f}"


def over_cap_reason(s: CourseStudioSettings, spend: Spend, estimate: Decimal) -> str | None:
    """Why this call may not run (the job's pause reason), or None."""
    period_cap, daily_cap = Decimal(s.period_cap_inr), Decimal(s.daily_cap_inr)
    if spend.period + estimate > period_cap:
        return f"Paused: monthly AI limit reached ({_rupees(spend.period)} of {_rupees(period_cap)})"
    if spend.today + estimate > daily_cap:
        return f"Paused: daily AI limit reached ({_rupees(spend.today)} of {_rupees(daily_cap)})"
    return None


def largest_step_estimate(s: CourseStudioSettings, max_tokens: int) -> Decimal:
    return call_cost(s, s.main_model, TYPICAL_INPUT_TOKENS, 0, max_tokens)
