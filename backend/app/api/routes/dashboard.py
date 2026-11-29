from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import PLAN_FEATURES, has_old_plan_premium_perks, has_plan_feature
from app.core.deps import get_current_user, require_role
from app.database import get_db
from app.models.user import Role, User

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/me/old-plan-perks")
async def get_my_old_plan_perks(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, bool]:
    """Old monthly PREMIUM plan perks (CV upload, 1:1 booking prompt): see
    has_old_plan_premium_perks (a live Premium Career pass also counts).
    Not "is Premium" -- that is GET /api/premium
    (`active`)."""
    return {"old_plan_premium_perks": await has_old_plan_premium_perks(db, user)}


@router.get("/me/plan-features")
async def get_my_plan_features(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, bool]:
    """Every known per-plan feature flag (see PLAN_FEATURES), resolved for the
    current user in one round trip -- the frontend equivalent of
    has_plan_feature(), so a page gate never has to hardcode a plan name."""
    return {key: await has_plan_feature(db, user, key) for key in PLAN_FEATURES}


@router.get("/admin/ping")
async def admin_ping(user=Depends(require_role(Role.ADMIN))) -> dict[str, str]:
    return {"message": f"hello admin {user.name}"}


@router.get("/instructor/ping")
async def instructor_ping(
    user=Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
) -> dict[str, str]:
    return {"message": f"hello instructor {user.name}"}


@router.get("/student/ping")
async def student_ping(user=Depends(require_role(Role.ADMIN, Role.STUDENT))) -> dict[str, str]:
    return {"message": f"hello student {user.name}"}
