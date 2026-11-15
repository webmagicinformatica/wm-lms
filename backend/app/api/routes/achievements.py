import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.core.slugify import slugify
from app.database import get_db
from app.models.achievement import Achievement, AchievementAward, AchievementAwardStatus
from app.models.user import Role, User
from app.schemas.achievement import (
    AchievementAwardAdminRead,
    AchievementAwardStatusUpdate,
    AchievementCreate,
    AchievementManualAwardRequest,
    AchievementRead,
    AchievementStudentRead,
    AchievementUpdate,
)
from app.services.achievement import admin_award_achievement, admin_revoke_achievement_award

router = APIRouter(prefix="/api", tags=["achievements"])


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "achievement"
    slug = base
    while await db.scalar(select(Achievement).where(Achievement.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_or_404(db: AsyncSession, achievement_id: UUID) -> Achievement:
    achievement = await db.get(Achievement, achievement_id)
    if achievement is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Achievement not found")
    return achievement


# --- Admin CRUD ---


@router.post("/admin/achievements", response_model=AchievementRead, status_code=status.HTTP_201_CREATED)
async def create_achievement(
    payload: AchievementCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Achievement:
    slug = payload.slug or await _unique_slug(db, payload.title)
    achievement = Achievement(
        title=payload.title,
        slug=slug,
        description=payload.description,
        icon_url=payload.icon_url,
        points=payload.points,
        trigger_type=payload.trigger_type,
        quiz_id=payload.quiz_id,
        threshold=payload.threshold,
    )
    db.add(achievement)
    await db.commit()
    await db.refresh(achievement)
    return achievement


@router.get("/admin/achievements", response_model=list[AchievementRead])
async def list_achievements_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Achievement]:
    return list(await db.scalars(select(Achievement).order_by(Achievement.created_at.desc())))


@router.get("/admin/achievements/{achievement_id}", response_model=AchievementRead)
async def get_achievement_admin(
    achievement_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Achievement:
    return await _get_or_404(db, achievement_id)


@router.patch("/admin/achievements/{achievement_id}", response_model=AchievementRead)
async def update_achievement(
    achievement_id: UUID,
    payload: AchievementUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Achievement:
    achievement = await _get_or_404(db, achievement_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(achievement, field, value)
    await db.commit()
    await db.refresh(achievement)
    return achievement


@router.delete("/admin/achievements/{achievement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_achievement(
    achievement_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    achievement = await _get_or_404(db, achievement_id)
    award_count = await db.scalar(
        select(func.count(AchievementAward.id)).where(AchievementAward.achievement_id == achievement_id)
    )
    if award_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete an achievement that has already been awarded to students",
        )
    await db.delete(achievement)
    await db.commit()


@router.get("/admin/achievements/{achievement_id}/awards", response_model=list[AchievementAwardAdminRead])
async def list_achievement_awards(
    achievement_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[AchievementAwardAdminRead]:
    await _get_or_404(db, achievement_id)
    awards = list(
        await db.scalars(
            select(AchievementAward)
            .where(AchievementAward.achievement_id == achievement_id)
            .order_by(AchievementAward.awarded_at.desc())
            .options(selectinload(AchievementAward.user))
        )
    )
    return [AchievementAwardAdminRead.from_award(a) for a in awards]


@router.post(
    "/admin/achievements/{achievement_id}/award",
    response_model=AchievementAwardAdminRead,
    status_code=status.HTTP_201_CREATED,
)
async def award_achievement_manually(
    achievement_id: UUID,
    payload: AchievementManualAwardRequest,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AchievementAwardAdminRead:
    achievement = await _get_or_404(db, achievement_id)
    if payload.user_id is not None:
        target_user = await db.get(User, payload.user_id)
    else:
        target_user = await db.scalar(select(User).where(User.email == payload.email))
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    award = await admin_award_achievement(db, target_user, achievement)
    await db.refresh(award, attribute_names=["user"])
    return AchievementAwardAdminRead.from_award(award)


@router.patch("/admin/achievement-awards/{award_id}", response_model=AchievementAwardAdminRead)
async def update_achievement_award_status(
    award_id: UUID,
    payload: AchievementAwardStatusUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AchievementAwardAdminRead:
    award = await db.get(AchievementAward, award_id, options=(selectinload(AchievementAward.user),))
    if award is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Award not found")
    if payload.status == AchievementAwardStatus.REVOKED:
        award = await admin_revoke_achievement_award(db, award)
    else:
        achievement = await _get_or_404(db, award.achievement_id)
        award = await admin_award_achievement(db, award.user, achievement)
    await db.refresh(award, attribute_names=["user"])
    return AchievementAwardAdminRead.from_award(award)


# --- Student ---


@router.get("/student/achievements", response_model=list[AchievementStudentRead])
async def list_my_achievements(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[AchievementStudentRead]:
    # Read-only: awards are granted by the events that earn them (see
    # app.services.rewards), never as a side effect of viewing this list.
    achievements = list(await db.scalars(select(Achievement).order_by(Achievement.created_at.asc())))
    awards = {
        a.achievement_id: a
        for a in await db.scalars(select(AchievementAward).where(AchievementAward.user_id == user.id))
    }
    return [
        AchievementStudentRead.from_achievement(a, awards.get(a.id)) for a in achievements
    ]
