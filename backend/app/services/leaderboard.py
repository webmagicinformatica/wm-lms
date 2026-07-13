from datetime import datetime, timezone
from typing import Literal, TypedDict
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.points_ledger import PointsLedgerEntry
from app.models.user import User

LeaderboardWindow = Literal["month", "all_time"]


class LeaderboardEntry(TypedDict):
    rank: int
    user_id: UUID
    name: str
    points: int


def _month_start() -> datetime:
    now = datetime.now(timezone.utc)
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def _points_by_user_query(window: LeaderboardWindow):
    """Sum of ledger points per user, positive totals only -- a user whose
    awards were all revoked (net zero or negative) drops off the board
    instead of showing as a 0-point entry."""
    query = select(PointsLedgerEntry.user_id, func.sum(PointsLedgerEntry.points).label("points"))
    if window == "month":
        query = query.where(PointsLedgerEntry.earned_at >= _month_start())
    return query.group_by(PointsLedgerEntry.user_id).having(func.sum(PointsLedgerEntry.points) > 0)


async def get_leaderboard(
    db: AsyncSession, *, window: LeaderboardWindow = "all_time", limit: int = 50
) -> list[LeaderboardEntry]:
    query = (
        _points_by_user_query(window)
        .order_by(func.sum(PointsLedgerEntry.points).desc(), PointsLedgerEntry.user_id.asc())
        .limit(limit)
    )
    rows = (await db.execute(query)).all()
    user_ids = [row.user_id for row in rows]
    users = {}
    if user_ids:
        users = {u.id: u for u in await db.scalars(select(User).where(User.id.in_(user_ids)))}

    entries: list[LeaderboardEntry] = []
    for rank, row in enumerate(rows, start=1):
        user = users.get(row.user_id)
        entries.append(
            {
                "rank": rank,
                "user_id": row.user_id,
                "name": user.name if user is not None else "Unknown",
                "points": int(row.points),
            }
        )
    return entries


async def get_user_rank(
    db: AsyncSession, user_id: UUID, *, window: LeaderboardWindow = "all_time"
) -> tuple[int | None, int]:
    """Returns (rank, points) for the given user in the given window, even
    if they fall outside the top-N returned by get_leaderboard. (None, 0) if
    they have no positive point total for the window."""
    points_sum = func.sum(PointsLedgerEntry.points)
    base = select(
        PointsLedgerEntry.user_id,
        points_sum.label("points"),
        func.row_number()
        .over(order_by=(points_sum.desc(), PointsLedgerEntry.user_id.asc()))
        .label("rank"),
    )
    if window == "month":
        base = base.where(PointsLedgerEntry.earned_at >= _month_start())
    subquery = base.group_by(PointsLedgerEntry.user_id).having(points_sum > 0).subquery()
    row = (
        await db.execute(
            select(subquery.c.rank, subquery.c.points).where(subquery.c.user_id == user_id)
        )
    ).first()
    if row is None:
        return None, 0
    return int(row.rank), int(row.points)
