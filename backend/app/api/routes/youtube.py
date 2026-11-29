"""'Subscribe on YouTube' prompt clicks, counted per day and placement."""

from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.user import Role, User
from app.models.youtube_click import YouTubeClick

router = APIRouter(prefix="/api", tags=["youtube"])

PLACEMENTS = {"dashboard", "lesson", "certificate", "footer", "email", "enrolled", "course", "other"}


class ClickIn(BaseModel):
    placement: str = Field(max_length=32)


@router.post("/public/youtube-click", status_code=204, dependencies=[Depends(rate_limit("youtube-click", 30, 3600))])
async def record_click(payload: ClickIn, db: AsyncSession = Depends(get_db)) -> None:
    placement = payload.placement if payload.placement in PLACEMENTS else "other"
    today = datetime.now(timezone.utc).date()
    stmt = insert(YouTubeClick).values(day=today, placement=placement, count=1)
    stmt = stmt.on_conflict_do_update(
        constraint="uq_youtube_click_day_placement", set_={"count": YouTubeClick.count + 1}
    )
    await db.execute(stmt)
    await db.commit()


@router.get("/admin/youtube-clicks")
async def click_summary(
    days: int = 30, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> dict:
    since: date = datetime.now(timezone.utc).date() - timedelta(days=days - 1)
    rows = (
        await db.execute(
            select(YouTubeClick.placement, func.sum(YouTubeClick.count))
            .where(YouTubeClick.day >= since)
            .group_by(YouTubeClick.placement)
            .order_by(func.sum(YouTubeClick.count).desc())
        )
    ).all()
    return {"days": days, "by_placement": [{"placement": p, "clicks": int(c)} for p, c in rows]}
