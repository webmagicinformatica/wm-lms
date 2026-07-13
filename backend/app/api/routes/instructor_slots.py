from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import require_plan_feature
from app.core.deps import get_current_user, require_role
from app.database import get_db
from app.models.instructor_slot import InstructorSlot, InstructorSlotStatus
from app.models.user import Role, User
from app.schemas.instructor_slot import (
    InstructorSlotBookRequest,
    InstructorSlotCreate,
    InstructorSlotPublicRead,
    InstructorSlotRead,
)

router = APIRouter(prefix="/api", tags=["instructor-slots"])

SLOT_DURATION = timedelta(minutes=30)
# A student may hold at most one booked slot per instructor within any
# rolling 7-day window -- enforced in book_slot below.
WEEKLY_BOOKING_WINDOW = timedelta(days=7)


def _read(slot: InstructorSlot, student_name: str | None) -> InstructorSlotRead:
    return InstructorSlotRead(
        id=slot.id,
        instructor_id=slot.instructor_id,
        starts_at=slot.starts_at,
        ends_at=slot.ends_at,
        status=slot.status,
        student_id=slot.student_id,
        student_name=student_name,
        topic=slot.topic,
        meeting_url=slot.meeting_url,
        created_at=slot.created_at,
        booked_at=slot.booked_at,
    )


# --- Instructor: manage own office-hours slots ---


@router.post("/instructor/slots", response_model=InstructorSlotRead, status_code=status.HTTP_201_CREATED)
async def create_slot(
    payload: InstructorSlotCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> InstructorSlotRead:
    slot = InstructorSlot(
        instructor_id=user.id, starts_at=payload.starts_at, ends_at=payload.starts_at + SLOT_DURATION
    )
    db.add(slot)
    await db.commit()
    await db.refresh(slot)
    return _read(slot, student_name=None)


@router.get("/instructor/slots", response_model=list[InstructorSlotRead])
async def list_my_slots(
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[InstructorSlotRead]:
    slots = await db.scalars(
        select(InstructorSlot)
        .where(InstructorSlot.instructor_id == user.id)
        .options(selectinload(InstructorSlot.student))
        .order_by(InstructorSlot.starts_at)
    )
    return [_read(s, s.student.name if s.student else None) for s in slots]


@router.delete("/instructor/slots/{slot_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_own_slot(
    slot_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    slot = await db.get(InstructorSlot, slot_id)
    if slot is None or slot.instructor_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Slot not found")
    if slot.status == InstructorSlotStatus.BOOKED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This slot is booked -- cancel the booking first",
        )
    await db.delete(slot)
    await db.commit()


# --- Students: browse an instructor's open slots, book, cancel ---


@router.get("/instructors/{instructor_id}/slots", response_model=list[InstructorSlotPublicRead])
async def list_instructor_open_slots(
    instructor_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[InstructorSlotPublicRead]:
    slots = await db.scalars(
        select(InstructorSlot)
        .where(
            InstructorSlot.instructor_id == instructor_id,
            InstructorSlot.status == InstructorSlotStatus.OPEN,
            InstructorSlot.starts_at > datetime.now(timezone.utc),
        )
        .order_by(InstructorSlot.starts_at)
    )
    return [InstructorSlotPublicRead.model_validate(s) for s in slots]


@router.get("/instructors/{instructor_id}/slots/mine", response_model=InstructorSlotRead | None)
async def get_my_booking_with_instructor(
    instructor_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> InstructorSlotRead | None:
    """The student's next upcoming booking with this instructor, if any --
    lets the "Talk to instructor" card show a confirmation instead of the
    slot picker once booked."""
    slot = await db.scalar(
        select(InstructorSlot)
        .where(
            InstructorSlot.instructor_id == instructor_id,
            InstructorSlot.student_id == user.id,
            InstructorSlot.status == InstructorSlotStatus.BOOKED,
            InstructorSlot.starts_at > datetime.now(timezone.utc),
        )
        .order_by(InstructorSlot.starts_at)
    )
    return _read(slot, student_name=user.name) if slot is not None else None


@router.post("/instructors/{instructor_id}/slots/{slot_id}/book", response_model=InstructorSlotRead)
async def book_slot(
    instructor_id: UUID,
    slot_id: UUID,
    payload: InstructorSlotBookRequest,
    user: User = Depends(require_plan_feature("instructor_connect")),
    db: AsyncSession = Depends(get_db),
) -> InstructorSlotRead:
    slot = await db.get(InstructorSlot, slot_id)
    if slot is None or slot.instructor_id != instructor_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Slot not found")
    if slot.status != InstructorSlotStatus.OPEN or slot.starts_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This slot is no longer available")

    existing_this_week = await db.scalar(
        select(InstructorSlot).where(
            InstructorSlot.instructor_id == instructor_id,
            InstructorSlot.student_id == user.id,
            InstructorSlot.status == InstructorSlotStatus.BOOKED,
            InstructorSlot.starts_at >= slot.starts_at - WEEKLY_BOOKING_WINDOW,
            InstructorSlot.starts_at <= slot.starts_at + WEEKLY_BOOKING_WINDOW,
        )
    )
    if existing_this_week is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You can only book one session per week with this instructor.",
        )

    slot.status = InstructorSlotStatus.BOOKED
    slot.student_id = user.id
    slot.topic = payload.topic
    slot.booked_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(slot)
    return _read(slot, student_name=user.name)


@router.post(
    "/instructors/{instructor_id}/slots/{slot_id}/cancel-booking", response_model=InstructorSlotRead
)
async def cancel_my_booking(
    instructor_id: UUID,
    slot_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> InstructorSlotRead:
    slot = await db.get(InstructorSlot, slot_id)
    if slot is None or slot.instructor_id != instructor_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Slot not found")
    if slot.student_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This isn't your booking")

    slot.status = InstructorSlotStatus.OPEN
    slot.student_id = None
    slot.topic = None
    slot.booked_at = None
    await db.commit()
    await db.refresh(slot)
    return _read(slot, student_name=None)
