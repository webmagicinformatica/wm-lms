from datetime import date, datetime, time, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal
from app.models.advisor import AdvisorAvailabilityRule, AdvisorSlot, AdvisorSlotStatus
from app.models.instructor_slot import InstructorAvailabilityRule, InstructorSlot, InstructorSlotStatus

# How far ahead active rules materialize real, bookable slot rows -- kept
# short and re-run often (see _slot_generation_loop in app.main) rather than
# generating years of slots up front, so a rule change or deactivation is
# reflected quickly and the tables don't fill with far-future rows nobody
# will book yet.
GENERATION_WINDOW_DAYS = 21


def _candidate_starts(
    day_of_week: int, start_time: time, end_time: time, duration: timedelta, window_start: date
) -> list[datetime]:
    """Every slot start (duration apart) between start_time and end_time
    (UTC), on each date in the next GENERATION_WINDOW_DAYS days that falls
    on day_of_week."""
    starts: list[datetime] = []
    for offset in range(GENERATION_WINDOW_DAYS):
        day = window_start + timedelta(days=offset)
        if day.weekday() != day_of_week:
            continue
        cursor = datetime.combine(day, start_time, tzinfo=timezone.utc)
        day_end = datetime.combine(day, end_time, tzinfo=timezone.utc)
        while cursor + duration <= day_end:
            starts.append(cursor)
            cursor += duration
    return starts


async def generate_instructor_slots(db: AsyncSession, instructor_id: UUID | None = None) -> int:
    """Materializes InstructorSlot rows for every active rule (optionally
    scoped to one instructor). Idempotent: skips any starts_at that already
    exists for that instructor, and never touches existing (including
    BOOKED) slots. Returns the number of slots created."""
    query = select(InstructorAvailabilityRule).where(InstructorAvailabilityRule.is_active.is_(True))
    if instructor_id is not None:
        query = query.where(InstructorAvailabilityRule.instructor_id == instructor_id)
    rules = list(await db.scalars(query))
    if not rules:
        return 0

    today = datetime.now(timezone.utc).date()
    now = datetime.now(timezone.utc)
    created = 0
    # Tracks starts_at already queued this call, per instructor -- guards
    # against duplicate inserts when two of an instructor's rules produce
    # overlapping candidate times (the DB existence check alone wouldn't
    # catch that, since nothing's committed yet mid-loop).
    queued: dict[UUID, set[datetime]] = {}
    for rule in rules:
        duration = timedelta(minutes=rule.slot_duration_minutes)
        candidates = _candidate_starts(rule.day_of_week, rule.start_time, rule.end_time, duration, today)
        if not candidates:
            continue
        existing = set(
            await db.scalars(
                select(InstructorSlot.starts_at).where(
                    InstructorSlot.instructor_id == rule.instructor_id,
                    InstructorSlot.starts_at.in_(candidates),
                )
            )
        )
        seen = queued.setdefault(rule.instructor_id, set())
        for starts_at in candidates:
            if starts_at in existing or starts_at in seen or starts_at <= now:
                continue
            db.add(
                InstructorSlot(
                    instructor_id=rule.instructor_id,
                    starts_at=starts_at,
                    ends_at=starts_at + duration,
                    status=InstructorSlotStatus.OPEN,
                )
            )
            seen.add(starts_at)
            created += 1
    if created:
        await db.commit()
    return created


async def generate_advisor_slots(db: AsyncSession) -> int:
    """Materializes AdvisorSlot rows for every active rule in the shared
    pool. Same idempotency/additive guarantees as generate_instructor_slots."""
    rules = list(
        await db.scalars(select(AdvisorAvailabilityRule).where(AdvisorAvailabilityRule.is_active.is_(True)))
    )
    if not rules:
        return 0

    today = datetime.now(timezone.utc).date()
    now = datetime.now(timezone.utc)
    created = 0
    queued: set[datetime] = set()
    for rule in rules:
        duration = timedelta(minutes=rule.slot_duration_minutes)
        candidates = _candidate_starts(rule.day_of_week, rule.start_time, rule.end_time, duration, today)
        if not candidates:
            continue
        existing = set(
            await db.scalars(select(AdvisorSlot.starts_at).where(AdvisorSlot.starts_at.in_(candidates)))
        )
        for starts_at in candidates:
            if starts_at in existing or starts_at in queued or starts_at <= now:
                continue
            db.add(
                AdvisorSlot(
                    starts_at=starts_at,
                    ends_at=starts_at + duration,
                    status=AdvisorSlotStatus.OPEN,
                    advisor_name=rule.advisor_name,
                )
            )
            queued.add(starts_at)
            created += 1
    if created:
        await db.commit()
    return created


async def generate_all_slots() -> None:
    """Called periodically from the app.main background loop (own session,
    same shape as maybe_run_scheduled_backup) -- tops up both slot pools
    from every active rule."""
    async with AsyncSessionLocal() as db:
        await generate_instructor_slots(db)
        await generate_advisor_slots(db)
