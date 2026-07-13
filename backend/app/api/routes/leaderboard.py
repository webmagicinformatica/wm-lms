from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.user import Role, User
from app.schemas.leaderboard import LeaderboardEntryRead, LeaderboardRead
from app.services.leaderboard import LeaderboardWindow, get_leaderboard, get_user_rank

router = APIRouter(prefix="/api", tags=["leaderboard"])


@router.get("/leaderboard", response_model=LeaderboardRead)
async def read_leaderboard(
    window: LeaderboardWindow = "all_time",
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> LeaderboardRead:
    entries = await get_leaderboard(db, window=window)
    me: LeaderboardEntryRead | None = None
    if not any(e["user_id"] == user.id for e in entries):
        rank, points = await get_user_rank(db, user.id, window=window)
        if rank is not None:
            me = LeaderboardEntryRead(rank=rank, user_id=user.id, name=user.name, points=points)
    return LeaderboardRead(window=window, entries=[LeaderboardEntryRead(**e) for e in entries], me=me)
