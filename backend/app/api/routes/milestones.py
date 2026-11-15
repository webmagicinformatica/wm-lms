import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.core.slugify import slugify
from app.database import get_db
from app.models.milestone import Milestone, MilestoneAward, MilestoneAwardStatus
from app.models.user import Role, User
from app.schemas.milestone import (
    MilestoneAwardAdminRead,
    MilestoneAwardStatusUpdate,
    MilestoneCreate,
    MilestoneManualAwardRequest,
    MilestoneRead,
    MilestoneStudentRead,
    MilestoneUpdate,
)
from app.services.milestone import admin_award_milestone, admin_revoke_milestone_award

router = APIRouter(prefix="/api", tags=["milestones"])


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "milestone"
    slug = base
    while await db.scalar(select(Milestone).where(Milestone.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_or_404(db: AsyncSession, milestone_id: UUID) -> Milestone:
    milestone = await db.get(Milestone, milestone_id)
    if milestone is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Milestone not found")
    return milestone


# --- Admin CRUD ---


@router.post("/admin/milestones", response_model=MilestoneRead, status_code=status.HTTP_201_CREATED)
async def create_milestone(
    payload: MilestoneCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Milestone:
    slug = payload.slug or await _unique_slug(db, payload.title)
    milestone = Milestone(
        title=payload.title,
        slug=slug,
        description=payload.description,
        icon_url=payload.icon_url,
        points=payload.points,
        trigger_type=payload.trigger_type,
        threshold=payload.threshold,
        learning_path_id=payload.learning_path_id,
    )
    db.add(milestone)
    await db.commit()
    await db.refresh(milestone)
    return milestone


@router.get("/admin/milestones", response_model=list[MilestoneRead])
async def list_milestones_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Milestone]:
    return list(await db.scalars(select(Milestone).order_by(Milestone.created_at.desc())))


@router.get("/admin/milestones/{milestone_id}", response_model=MilestoneRead)
async def get_milestone_admin(
    milestone_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Milestone:
    return await _get_or_404(db, milestone_id)


@router.patch("/admin/milestones/{milestone_id}", response_model=MilestoneRead)
async def update_milestone(
    milestone_id: UUID,
    payload: MilestoneUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Milestone:
    milestone = await _get_or_404(db, milestone_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(milestone, field, value)
    await db.commit()
    await db.refresh(milestone)
    return milestone


@router.delete("/admin/milestones/{milestone_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_milestone(
    milestone_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    milestone = await _get_or_404(db, milestone_id)
    award_count = await db.scalar(
        select(func.count(MilestoneAward.id)).where(MilestoneAward.milestone_id == milestone_id)
    )
    if award_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete a milestone that has already been awarded to students",
        )
    await db.delete(milestone)
    await db.commit()


@router.get("/admin/milestones/{milestone_id}/awards", response_model=list[MilestoneAwardAdminRead])
async def list_milestone_awards(
    milestone_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[MilestoneAwardAdminRead]:
    await _get_or_404(db, milestone_id)
    awards = list(
        await db.scalars(
            select(MilestoneAward)
            .where(MilestoneAward.milestone_id == milestone_id)
            .order_by(MilestoneAward.awarded_at.desc())
            .options(selectinload(MilestoneAward.user))
        )
    )
    return [MilestoneAwardAdminRead.from_award(a) for a in awards]


@router.post(
    "/admin/milestones/{milestone_id}/award",
    response_model=MilestoneAwardAdminRead,
    status_code=status.HTTP_201_CREATED,
)
async def award_milestone_manually(
    milestone_id: UUID,
    payload: MilestoneManualAwardRequest,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> MilestoneAwardAdminRead:
    milestone = await _get_or_404(db, milestone_id)
    if payload.user_id is not None:
        target_user = await db.get(User, payload.user_id)
    else:
        target_user = await db.scalar(select(User).where(User.email == payload.email))
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    award = await admin_award_milestone(db, target_user, milestone)
    await db.refresh(award, attribute_names=["user"])
    return MilestoneAwardAdminRead.from_award(award)


@router.patch("/admin/milestone-awards/{award_id}", response_model=MilestoneAwardAdminRead)
async def update_milestone_award_status(
    award_id: UUID,
    payload: MilestoneAwardStatusUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> MilestoneAwardAdminRead:
    award = await db.get(MilestoneAward, award_id, options=(selectinload(MilestoneAward.user),))
    if award is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Award not found")
    if payload.status == MilestoneAwardStatus.REVOKED:
        award = await admin_revoke_milestone_award(db, award)
    else:
        milestone = await _get_or_404(db, award.milestone_id)
        award = await admin_award_milestone(db, award.user, milestone)
    await db.refresh(award, attribute_names=["user"])
    return MilestoneAwardAdminRead.from_award(award)


# --- Student ---


@router.get("/student/milestones", response_model=list[MilestoneStudentRead])
async def list_my_milestones(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[MilestoneStudentRead]:
    # Read-only: awards are granted by the events that earn them (see
    # app.services.rewards), never as a side effect of viewing this list.
    milestones = list(await db.scalars(select(Milestone).order_by(Milestone.created_at.asc())))
    awards = {
        a.milestone_id: a
        for a in await db.scalars(select(MilestoneAward).where(MilestoneAward.user_id == user.id))
    }
    return [
        MilestoneStudentRead.from_milestone(m, awards.get(m.id)) for m in milestones
    ]
