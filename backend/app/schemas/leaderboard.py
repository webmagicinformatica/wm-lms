from uuid import UUID

from pydantic import BaseModel

from app.services.leaderboard import LeaderboardWindow


class LeaderboardEntryRead(BaseModel):
    rank: int
    user_id: UUID
    name: str
    points: int


class LeaderboardRead(BaseModel):
    window: LeaderboardWindow
    entries: list[LeaderboardEntryRead]
    me: LeaderboardEntryRead | None
