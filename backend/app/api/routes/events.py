from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import (
    ensure_course_owner_or_admin,
    get_current_user_optional,
    require_role,
)
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.models.course import Course
from app.models.event import Event
from app.models.event_registration import EventRegistration
from app.models.classroom import Classroom, ClassroomCourse, ClassroomStatus
from app.models.user import Role, User
from app.schemas.event import (
    EventAdminPage,
    EventCreate,
    EventRead,
    EventRegistrationCreate,
    EventRegistrationRead,
    EventUpdate,
    ClassroomSummary,
)
from app.schemas.pagination import Page
from app.services.google_calendar import add_calendar_attendee, create_meet_event, delete_calendar_event
from app.services.google_contacts import sync_google_contact
from app.services.mailer import trigger_email
from app.services.taxonomy import create_mixed_tools, get_or_create_tags, update_mixed_tools
from app.services.site_features import require_feature

router = APIRouter(prefix="/api", tags=["events"])

EVENT_OPTIONS = (selectinload(Event.category), selectinload(Event.tags), selectinload(Event.tools))


async def _get_event_or_404(db: AsyncSession, event_id: UUID) -> Event:
    event = await db.get(Event, event_id, options=EVENT_OPTIONS)
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    return event


async def _classrooms_by_course(
    db: AsyncSession, course_ids: set[UUID]
) -> dict[UUID, Classroom]:
    """First published Classroom bundling each course, keyed by course_id --
    used so an event tied to a bundled course can link to the more complete
    Classroom (with all its courses/batches) instead of the bare event page."""
    if not course_ids:
        return {}
    rows = (
        await db.execute(
            select(ClassroomCourse.course_id, Classroom)
            .join(Classroom, Classroom.id == ClassroomCourse.classroom_id)
            .where(
                ClassroomCourse.course_id.in_(course_ids),
                Classroom.status == ClassroomStatus.PUBLISHED,
            )
        )
    ).all()
    result: dict[UUID, Classroom] = {}
    for course_id, classroom in rows:
        result.setdefault(course_id, classroom)
    return result


async def _classrooms_by_id(db: AsyncSession, classroom_ids: set[UUID]) -> dict[UUID, Classroom]:
    """Classrooms explicitly linked via Event.classroom_id -- used for events (e.g. a
    demo lecture for a classroom with no courses yet) that can't be derived from
    a course/Classroom bundling relationship."""
    if not classroom_ids:
        return {}
    rows = list(await db.scalars(select(Classroom).where(Classroom.id.in_(classroom_ids))))
    return {p.id: p for p in rows}


def _event_to_read(
    event: Event, direct_classrooms: dict[UUID, Classroom], course_classrooms: dict[UUID, Classroom]
) -> EventRead:
    read = EventRead.model_validate(event)
    classroom = direct_classrooms.get(event.classroom_id) if event.classroom_id else None
    if classroom is None and event.course_id:
        classroom = course_classrooms.get(event.course_id)
    if classroom is not None:
        read.classroom = ClassroomSummary.model_validate(classroom)
    return read


async def _events_to_read(db: AsyncSession, events: list[Event]) -> list[EventRead]:
    direct_classrooms = await _classrooms_by_id(db, {e.classroom_id for e in events if e.classroom_id})
    course_classrooms = await _classrooms_by_course(db, {e.course_id for e in events if e.course_id})
    return [_event_to_read(e, direct_classrooms, course_classrooms) for e in events]


@router.get(
    "/events", response_model=list[EventRead],
    dependencies=[Depends(require_feature("live_training"))],
)
async def list_public_events(
    classroom_id: UUID | None = None, db: AsyncSession = Depends(get_db)
) -> list[EventRead]:
    now = datetime.now(timezone.utc)
    query = (
        select(Event)
        .where(Event.is_public.is_(True), Event.starts_at >= now)
        .order_by(Event.starts_at)
        .options(*EVENT_OPTIONS)
    )
    if classroom_id is not None:
        # Only the direct link (Event.classroom_id) is queryable at the SQL
        # level -- the derived via-course link is resolved in Python by
        # _events_to_read, same as everywhere else that reads `.classroom`.
        query = query.where(Event.classroom_id == classroom_id)
    events = list(await db.scalars(query))
    return await _events_to_read(db, events)


@router.get("/admin/events", response_model=list[EventRead])
async def list_all_events_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[EventRead]:
    query = select(Event).order_by(Event.starts_at.desc()).options(*EVENT_OPTIONS)
    events = list(await db.scalars(query))
    return await _events_to_read(db, events)


@router.get("/admin/events/paged", response_model=EventAdminPage)
async def list_events_admin_paged(
    page_params: PageParams = Depends(),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> EventAdminPage:
    """Paginated admin events table, with each event's registration count
    (one grouped query instead of a registrations fetch per row). The
    unpaginated /admin/events stays for pickers and the dashboard."""
    query = select(Event).order_by(Event.starts_at.desc(), Event.id).options(*EVENT_OPTIONS)
    events, total = await paginate_scalars(db, query, page_params)
    counts: dict[UUID, int] = {}
    if events:
        counts = dict(
            (
                await db.execute(
                    select(EventRegistration.event_id, func.count(EventRegistration.id))
                    .where(EventRegistration.event_id.in_([e.id for e in events]))
                    .group_by(EventRegistration.event_id)
                )
            ).all()
        )
    return EventAdminPage(
        items=await _events_to_read(db, events),
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
        registration_counts={e.id: counts.get(e.id, 0) for e in events},
    )


@router.get("/admin/events/{event_id}", response_model=EventRead)
async def get_event_admin(
    event_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> EventRead:
    event = await _get_event_or_404(db, event_id)
    return (await _events_to_read(db, [event]))[0]


@router.get(
    "/events/{event_id}", response_model=EventRead,
    dependencies=[Depends(require_feature("live_training"))],
)
async def get_public_event(event_id: UUID, db: AsyncSession = Depends(get_db)) -> EventRead:
    event = await _get_event_or_404(db, event_id)
    if not event.is_public:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    return (await _events_to_read(db, [event]))[0]


@router.post(
    "/events", response_model=EventRead, status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_feature("live_training"))],
)
async def create_event(
    payload: EventCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> EventRead:
    if payload.course_id is not None:
        course = await db.get(Course, payload.course_id)
        if course is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        ensure_course_owner_or_admin(user, course.instructor_id)

    if payload.classroom_id is not None:
        if user.role != Role.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins can link an event to a classroom",
            )
        classroom = await db.get(Classroom, payload.classroom_id)
        if classroom is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")

    fields = payload.model_dump(exclude={"tag_names", "tool_names", "cert_names"})
    tags = await get_or_create_tags(db, payload.tag_names)
    tools = await create_mixed_tools(db, payload.tool_names, payload.cert_names)
    event = Event(**fields, tags=tags, tools=tools)
    db.add(event)
    await db.commit()
    await db.refresh(event, attribute_names=["category", "tags", "tools"])

    # Create the calendar invite immediately, with no attendees yet --
    # register_for_event adds each registrant to it as they sign up.
    calendar_event = await create_meet_event(
        db,
        source="event",
        summary=event.title,
        description=event.description or "",
        starts_at=event.starts_at,
        ends_at=event.ends_at or event.starts_at + timedelta(hours=1),
        attendee_emails=[],
    )
    if calendar_event is not None:
        google_event_id, meet_link = calendar_event
        event.google_event_id = google_event_id
        if not event.meeting_url and meet_link:
            event.meeting_url = meet_link
        await db.commit()
        await db.refresh(event, attribute_names=["category", "tags", "tools"])

    return (await _events_to_read(db, [event]))[0]


@router.patch(
    "/events/{event_id}", response_model=EventRead,
    dependencies=[Depends(require_feature("live_training"))],
)
async def update_event(
    event_id: UUID,
    payload: EventUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> EventRead:
    event = await _get_event_or_404(db, event_id)
    if event.course_id is not None:
        course = await db.get(Course, event.course_id)
        ensure_course_owner_or_admin(user, course.instructor_id)
    elif user.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can edit this event"
        )

    updates = payload.model_dump(exclude_unset=True)
    tag_names = updates.pop("tag_names", None)
    tool_names = updates.pop("tool_names", None)
    cert_names = updates.pop("cert_names", None)

    if "classroom_id" in updates and updates["classroom_id"] is not None:
        if user.role != Role.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins can link an event to a classroom",
            )
        classroom = await db.get(Classroom, updates["classroom_id"])
        if classroom is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")

    for field, value in updates.items():
        setattr(event, field, value)
    if tag_names is not None:
        event.tags = await get_or_create_tags(db, tag_names)
    merged_tools = await update_mixed_tools(db, event.tools, tool_names, cert_names)
    if merged_tools is not None:
        event.tools = merged_tools
    await db.commit()
    await db.refresh(event, attribute_names=["category", "tags", "tools"])
    return (await _events_to_read(db, [event]))[0]


@router.delete(
    "/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_feature("live_training"))],
)
async def delete_event(
    event_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    event = await _get_event_or_404(db, event_id)
    if event.course_id is not None:
        course = await db.get(Course, event.course_id)
        ensure_course_owner_or_admin(user, course.instructor_id)
    elif user.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can delete this event"
        )

    # Registrations are pure detail records of the event (unlike an
    # Enrollment/Order, which represent a standing transaction) -- they have
    # no meaning once the event is gone, so remove them rather than block.
    await db.execute(delete(EventRegistration).where(EventRegistration.event_id == event_id))
    await db.delete(event)
    await db.commit()

    if event.google_event_id:
        await delete_calendar_event(db, event.google_event_id)


@router.post(
    "/events/{event_id}/register",
    response_model=EventRegistrationRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_feature("live_training"))],
)
async def register_for_event(
    event_id: UUID,
    payload: EventRegistrationCreate,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> EventRegistration:
    event = await _get_event_or_404(db, event_id)
    if not event.is_public:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    existing = await db.scalar(
        select(EventRegistration).where(
            EventRegistration.event_id == event.id,
            EventRegistration.email == payload.email,
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Already registered for this event"
        )

    registration = EventRegistration(
        event_id=event.id,
        user_id=user.id if user else None,
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
    )
    db.add(registration)
    await db.commit()
    await db.refresh(registration)

    trigger_email(
        "event_registration_confirmation",
        registration.email,
        {
            "user_name": registration.name,
            "event_title": event.title,
            "event_starts_at": event.starts_at.isoformat(),
            "meeting_url": event.meeting_url or "",
        },
    )
    sync_google_contact("event_registration", registration.name, registration.email, registration.phone)
    if event.google_event_id:
        await add_calendar_attendee(db, event.google_event_id, registration.email)
    return registration


@router.get("/admin/events/{event_id}/registrations", response_model=list[EventRegistrationRead])
async def list_event_registrations(
    event_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[EventRegistration]:
    event = await _get_event_or_404(db, event_id)
    if event.course_id is not None:
        course = await db.get(Course, event.course_id)
        ensure_course_owner_or_admin(user, course.instructor_id)
    elif user.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can view this event's registrations"
        )

    query = select(EventRegistration).where(EventRegistration.event_id == event_id)
    return list(await db.scalars(query))


@router.get(
    "/admin/events/{event_id}/registrations/paged", response_model=Page[EventRegistrationRead]
)
async def list_event_registrations_paged(
    event_id: UUID,
    page_params: PageParams = Depends(),
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Page[EventRegistrationRead]:
    """Same access rules as list_event_registrations, one page at a time."""
    event = await _get_event_or_404(db, event_id)
    if event.course_id is not None:
        course = await db.get(Course, event.course_id)
        ensure_course_owner_or_admin(user, course.instructor_id)
    elif user.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can view this event's registrations"
        )

    query = (
        select(EventRegistration)
        .where(EventRegistration.event_id == event_id)
        .order_by(EventRegistration.created_at.desc(), EventRegistration.id)
    )
    registrations, total = await paginate_scalars(db, query, page_params)
    return Page[EventRegistrationRead](
        items=[EventRegistrationRead.model_validate(r) for r in registrations],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )
