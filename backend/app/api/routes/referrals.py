from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.user import Role, User
from app.services.referrals import ensure_referral_code, referral_stats

router = APIRouter(prefix="/api", tags=["referrals"])


class ReferralRead(BaseModel):
    code: str
    signups: int
    qualified: int
    credits_earned: int
    credits_used: int
    credits_available: int
    next_credit_in: int
    per_credit: int


@router.get("/student/referrals", response_model=ReferralRead)
async def my_referrals(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> ReferralRead:
    code = await ensure_referral_code(db, user)
    return ReferralRead(code=code, **await referral_stats(db, user))
