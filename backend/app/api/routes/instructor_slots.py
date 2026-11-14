from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import require_plan_feature
from app.core.deps import get_current_user, require_role
from app.database import get_db
from app.models.instructor_slot import InstructorAvailabilityRule, InstructorSlot, InstructorSlotStatus
from app.models.user import Role, User
from app.schemas.instructor_slot import (
    InstructorAvailabilityRuleCreate,
    InstructorAvailabilityRuleRead,
    InstructorAvailabilityRuleUpdate,
    InstructorCalendarCcRead,
    InstructorCalendarCcUpdate,
    InstructorSlotBookRequest,
    InstructorSlotCreate,
    InstructorSlotPage,
    InstructorSlotPublicRead,
    InstructorSlotRead,
)
from app.services.availability import generate_instructor_slots
from app.services.google_calendar import create_meet_event, delete_calendar_event, get_calendar_settings
from app.services.mailer import render_template
from app.services.site_features import require_feature

DEFAULT_INSTRUCTOR_EVENT_TITLE = "1:1 session with {{instructor_name}}"

router = APIRouter(prefix="/api", tags=["instructor-slots"])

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


@router.post(
    "/instructor/slots", response_model=InstructorSlotRead, status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_feature("live_training"))],
)
async def create_slot(
    payload: InstructorSlotCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> InstructorSlotRead:
    instructor_id = payload.instructor_id if (user.role == Role.ADMIN and payload.instructor_id) else user.id
    slot = InstructorSlot(
        instructor_id=instructor_id,
        starts_at=payload.starts_at,
        ends_at=payload.starts_at + timedelta(minutes=payload.duration_minutes),
    )
    db.add(slot)
    await db.commit()
    await db.refresh(slot)
    return _read(slot, student_name=None)


@router.get(
    "/instructor/slots", response_model=InstructorSlotPage,
    dependencies=[Depends(require_feature("live_training"))],
)
async def list_my_slots(
    instructor_id: UUID | None = Query(
        default=None, description="Admin-only: view another instructor's slots"
    ),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> InstructorSlotPage:
    target_instructor_id = instructor_id if (user.role == Role.ADMIN and instructor_id) else user.id
    base = select(InstructorSlot).where(InstructorSlot.instructor_id == target_instructor_id)
    total = await db.scalar(select(func.count()).select_from(base.subquery())) or 0
    slots = await db.scalars(
        base.options(selectinload(InstructorSlot.student))
        .order_by(InstructorSlot.starts_at)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = [_read(s, s.student.name if s.student else None) for s in slots]
    return InstructorSlotPage(items=items, total=total, page=page, page_size=page_size)


@router.delete(
    "/instructor/slots/{slot_id}", status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_feature("live_training"))],
)
async def delete_own_slot(
    slot_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    slot = await db.get(InstructorSlot, slot_id)
    if slot is None or (user.role != Role.ADMIN and slot.instructor_id != user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Slot not found")
    if slot.status == InstructorSlotStatus.BOOKED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This slot is booked -- cancel the booking first",
        )
    await db.delete(slot)
    await db.commit()


@router.delete(
    "/instructor/slots", status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_feature("live_training"))],
)
async def delete_all_slots(
    instructor_id: UUID | None = Query(
        default=None, description="Admin-only: target another instructor's slots"
    ),
    force: bool = Query(default=False, description="Admin-only: also delete booked slots"),
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Bulk-clears an instructor's slot list -- e.g. to reset before
    re-generating from new availability rules. Skips booked slots unless an
    admin explicitly passes force=true, mirroring delete_own_slot's
    single-slot protection."""
    target_instructor_id = instructor_id if (user.role == Role.ADMIN and instructor_id) else user.id
    query = delete(InstructorSlot).where(InstructorSlot.instructor_id == target_instructor_id)
    if not (force and user.role == Role.ADMIN):
        query = query.where(InstructorSlot.status != InstructorSlotStatus.BOOKED)
    await db.execute(query)
    await db.commit()


# --- Students: browse an instructor's open slots, book, cancel ---


@router.get(
    "/instructors/{instructor_id}/slots", response_model=list[InstructorSlotPublicRead],
    dependencies=[Depends(require_feature("live_training"))],
)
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


@router.get(
    "/instructors/{instructor_id}/slots/mine", response_model=InstructorSlotRead | None,
    dependencies=[Depends(require_feature("live_training"))],
)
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


@router.post(
    "/instructors/{instructor_id}/slots/{slot_id}/book", response_model=InstructorSlotRead,
    dependencies=[Depends(require_feature("live_training"))],
)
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

    # Checked here as a plain read (not atomic) -- the actual reservation
    # below is what closes the real double-booking race; this is just the
    # weekly-limit business rule, whose window for a genuine simultaneous
    # collision is negligible next to the slot-stealing race.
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

    # Atomic conditional UPDATE (not a read-then-write) so two students
    # booking the same slot in the same instant can't both succeed: the
    # WHERE clause is re-checked against the committed row, so only the
    # first UPDATE actually matches -- the second sees rowcount 0 and gets
    # a 409, rather than silently overwriting the first student's booking.
    result = await db.execute(
        update(InstructorSlot)
        .where(
            InstructorSlot.id == slot_id,
            InstructorSlot.status == InstructorSlotStatus.OPEN,
            InstructorSlot.starts_at > datetime.now(timezone.utc),
        )
        .values(
            status=InstructorSlotStatus.BOOKED,
            student_id=user.id,
            topic=payload.topic,
            booked_at=datetime.now(timezone.utc),
        )
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This slot is no longer available")
    await db.commit()
    await db.refresh(slot)

    instructor = await db.get(User, instructor_id)
    attendee_emails = [e for e in [user.email, instructor.email if instructor else None] if e]
    if instructor and instructor.calendar_cc_email:
        attendee_emails.append(instructor.calendar_cc_email)
    attendee_emails = list(dict.fromkeys(attendee_emails))  # de-dupe, preserve order

    calendar_settings = await get_calendar_settings(db)
    title_template = calendar_settings.instructor_event_title if calendar_settings else DEFAULT_INSTRUCTOR_EVENT_TITLE
    summary = render_template(
        title_template,
        {
            "instructor_name": instructor.name if instructor else "instructor",
            "student_name": user.name,
            "topic": payload.topic or "",
        },
    )
    event = await create_meet_event(
        db,
        source="instructor_slot",
        summary=summary,
        description=payload.topic or "",
        starts_at=slot.starts_at,
        ends_at=slot.ends_at,
        attendee_emails=attendee_emails,
    )
    if event is not None:
        slot.google_event_id, slot.meeting_url = event
        await db.commit()
        await db.refresh(slot)

    return _read(slot, student_name=user.name)


@router.post(
    "/instructors/{instructor_id}/slots/{slot_id}/cancel-booking", response_model=InstructorSlotRead,
    dependencies=[Depends(require_feature("live_training"))],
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

    if slot.google_event_id:
        await delete_calendar_event(db, slot.google_event_id)

    slot.status = InstructorSlotStatus.OPEN
    slot.student_id = None
    slot.topic = None
    slot.booked_at = None
    slot.google_event_id = None
    slot.meeting_url = None
    await db.commit()
    await db.refresh(slot)
    return _read(slot, student_name=None)


# --- Instructor: recurring weekly availability (materialized into real slots) ---


@router.post(
    "/instructor/availability-rules",
    response_model=InstructorAvailabilityRuleRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_feature("live_training"))],
)
async def create_availability_rule(
    payload: InstructorAvailabilityRuleCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> InstructorAvailabilityRuleRead:
    instructor_id = payload.instructor_id if (user.role == Role.ADMIN and payload.instructor_id) else user.id
    rule = InstructorAvailabilityRule(
        instructor_id=instructor_id,
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
        slot_duration_minutes=payload.slot_duration_minutes,
    )
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    await generate_instructor_slots(db, instructor_id=instructor_id)
    return InstructorAvailabilityRuleRead.model_validate(rule)


@router.get(
    "/instructor/availability-rules", response_model=list[InstructorAvailabilityRuleRead],
    dependencies=[Depends(require_feature("live_training"))],
)
async def list_availability_rules(
    instructor_id: UUID | None = Query(
        default=None, description="Admin-only: view another instructor's rules"
    ),
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[InstructorAvailabilityRuleRead]:
    target_instructor_id = instructor_id if (user.role == Role.ADMIN and instructor_id) else user.id
    rules = await db.scalars(
        select(InstructorAvailabilityRule)
        .where(InstructorAvailabilityRule.instructor_id == target_instructor_id)
        .order_by(InstructorAvailabilityRule.day_of_week, InstructorAvailabilityRule.start_time)
    )
    return [InstructorAvailabilityRuleRead.model_validate(r) for r in rules]


@router.patch(
    "/instructor/availability-rules/{rule_id}", response_model=InstructorAvailabilityRuleRead,
    dependencies=[Depends(require_feature("live_training"))],
)
async def update_availability_rule(
    rule_id: UUID,
    payload: InstructorAvailabilityRuleUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> InstructorAvailabilityRuleRead:
    rule = await db.get(InstructorAvailabilityRule, rule_id)
    if rule is None or (user.role != Role.ADMIN and rule.instructor_id != user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found")
    rule.is_active = payload.is_active
    await db.commit()
    await db.refresh(rule)
    if rule.is_active:
        await generate_instructor_slots(db, instructor_id=rule.instructor_id)
    return InstructorAvailabilityRuleRead.model_validate(rule)


@router.delete(
    "/instructor/availability-rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_feature("live_training"))],
)
async def delete_availability_rule(
    rule_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    rule = await db.get(InstructorAvailabilityRule, rule_id)
    if rule is None or (user.role != Role.ADMIN and rule.instructor_id != user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found")
    await db.delete(rule)
    await db.commit()


# --- Instructor: personal calendar-invite CC (Office Hours only -- Talk to
# Advisor's equivalent is the site-wide GoogleCalendarSettings.cc_email) ---


@router.get(
    "/instructor/calendar-cc", response_model=InstructorCalendarCcRead,
    dependencies=[Depends(require_feature("live_training"))],
)
async def get_calendar_cc(
    instructor_id: UUID | None = Query(
        default=None, description="Admin-only: view another instructor's calendar CC"
    ),
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> InstructorCalendarCcRead:
    target_id = instructor_id if (user.role == Role.ADMIN and instructor_id) else user.id
    target = await db.get(User, target_id)
    return InstructorCalendarCcRead(calendar_cc_email=target.calendar_cc_email if target else None)


@router.patch(
    "/instructor/calendar-cc", response_model=InstructorCalendarCcRead,
    dependencies=[Depends(require_feature("live_training"))],
)
async def update_calendar_cc(
    payload: InstructorCalendarCcUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> InstructorCalendarCcRead:
    target_id = payload.instructor_id if (user.role == Role.ADMIN and payload.instructor_id) else user.id
    target = await db.get(User, target_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Instructor not found")
    target.calendar_cc_email = payload.calendar_cc_email or None
    await db.commit()
    return InstructorCalendarCcRead(calendar_cc_email=target.calendar_cc_email)
