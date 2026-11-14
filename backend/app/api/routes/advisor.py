from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.models.advisor import (
    AdvisorAvailabilityRule,
    AdvisorEnquiry,
    AdvisorEnquiryStatus,
    AdvisorSlot,
    AdvisorSlotStatus,
)
from app.models.user import Role, User
from app.schemas.advisor import (
    AdvisorAvailabilityRuleCreate,
    AdvisorAvailabilityRuleRead,
    AdvisorAvailabilityRuleUpdate,
    AdvisorEnquiryCreate,
    AdvisorEnquiryRead,
    AdvisorEnquiryStatusUpdate,
    AdvisorSlotCreate,
    AdvisorSlotPage,
    AdvisorSlotPublicRead,
    AdvisorSlotRead,
)
from app.services.availability import generate_advisor_slots
from app.services.google_calendar import create_meet_event, get_calendar_settings
from app.services.google_contacts import sync_google_contact
from app.services.mailer import get_notify_email, render_template, trigger_email
from app.services.site_features import require_feature

router = APIRouter(prefix="/api", tags=["advisor"])

DEFAULT_ADVISOR_EVENT_TITLE = "Advisor call with {{name}}"


def _enquiry_read(enquiry: AdvisorEnquiry, slot_starts_at: datetime | None) -> AdvisorEnquiryRead:
    return AdvisorEnquiryRead(
        id=enquiry.id,
        slot_id=enquiry.slot_id,
        slot_starts_at=slot_starts_at,
        name=enquiry.name,
        email=enquiry.email,
        phone=enquiry.phone,
        message=enquiry.message,
        meet_link=enquiry.google_meet_link,
        status=enquiry.status,
        created_at=enquiry.created_at,
    )


# --- Admin: manage the shared advisor-slot pool and follow up on enquiries ---


@router.post("/admin/advisor-slots", response_model=AdvisorSlotRead, status_code=status.HTTP_201_CREATED)
async def create_advisor_slot(
    payload: AdvisorSlotCreate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdvisorSlotRead:
    slot = AdvisorSlot(
        starts_at=payload.starts_at,
        ends_at=payload.starts_at + timedelta(minutes=payload.duration_minutes),
        advisor_name=payload.advisor_name,
    )
    db.add(slot)
    await db.commit()
    await db.refresh(slot)
    return AdvisorSlotRead.model_validate(slot)


@router.get("/admin/advisor-slots", response_model=AdvisorSlotPage)
async def list_advisor_slots(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdvisorSlotPage:
    total = await db.scalar(select(func.count(AdvisorSlot.id))) or 0
    slots = await db.scalars(
        select(AdvisorSlot)
        .order_by(AdvisorSlot.starts_at)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = [AdvisorSlotRead.model_validate(s) for s in slots]
    return AdvisorSlotPage(items=items, total=total, page=page, page_size=page_size)


@router.delete("/admin/advisor-slots/{slot_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_advisor_slot(
    slot_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    slot = await db.get(AdvisorSlot, slot_id)
    if slot is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Slot not found")
    if slot.status == AdvisorSlotStatus.BOOKED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This slot is booked -- it can't be deleted",
        )
    await db.delete(slot)
    await db.commit()


@router.delete("/admin/advisor-slots", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_advisor_slots(
    force: bool = Query(default=False, description="Also delete booked slots"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Bulk-clears the shared advisor-slot pool. Skips booked slots unless
    force=true, mirroring delete_advisor_slot's single-slot protection."""
    query = delete(AdvisorSlot)
    if not force:
        query = query.where(AdvisorSlot.status != AdvisorSlotStatus.BOOKED)
    await db.execute(query)
    await db.commit()


@router.get("/admin/advisor-enquiries", response_model=list[AdvisorEnquiryRead])
async def list_advisor_enquiries(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[AdvisorEnquiryRead]:
    enquiries = await db.scalars(
        select(AdvisorEnquiry)
        .options(selectinload(AdvisorEnquiry.slot))
        .order_by(AdvisorEnquiry.created_at.desc())
    )
    return [_enquiry_read(e, e.slot.starts_at if e.slot else None) for e in enquiries]


@router.patch("/admin/advisor-enquiries/{enquiry_id}", response_model=AdvisorEnquiryRead)
async def update_advisor_enquiry_status(
    enquiry_id: UUID,
    payload: AdvisorEnquiryStatusUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdvisorEnquiryRead:
    enquiry = await db.scalar(
        select(AdvisorEnquiry)
        .where(AdvisorEnquiry.id == enquiry_id)
        .options(selectinload(AdvisorEnquiry.slot))
    )
    if enquiry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")

    slot_starts_at = enquiry.slot.starts_at if enquiry.slot else None
    enquiry.status = payload.status
    await db.commit()
    await db.refresh(enquiry)
    return _enquiry_read(enquiry, slot_starts_at)


# --- Public: browse open slots, book a callback ---


@router.get(
    "/public/advisor-slots", response_model=list[AdvisorSlotPublicRead],
    dependencies=[Depends(require_feature("live_training"))],
)
async def list_open_advisor_slots(db: AsyncSession = Depends(get_db)) -> list[AdvisorSlotPublicRead]:
    slots = await db.scalars(
        select(AdvisorSlot)
        .where(
            AdvisorSlot.status == AdvisorSlotStatus.OPEN,
            AdvisorSlot.starts_at > datetime.now(timezone.utc),
        )
        .order_by(AdvisorSlot.starts_at)
    )
    return [AdvisorSlotPublicRead.model_validate(s) for s in slots]


@router.post(
    "/public/advisor-slots/{slot_id}/book",
    response_model=AdvisorEnquiryRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_feature("live_training"))],
)
async def book_advisor_slot(
    slot_id: UUID,
    payload: AdvisorEnquiryCreate,
    db: AsyncSession = Depends(get_db),
) -> AdvisorEnquiryRead:
    """Public. No auth required -- prospects reach this from the marketing
    site's "Talk to Advisor" buttons, mirroring /api/contact."""
    slot = await db.get(AdvisorSlot, slot_id)
    if slot is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Slot not found")

    # Atomic conditional UPDATE (not a read-then-write) so two visitors
    # booking the same slot in the same instant can't both succeed: the
    # WHERE clause is re-checked against the committed row, so only the
    # first UPDATE actually matches -- the second sees rowcount 0 and gets
    # a 409, rather than silently overwriting the first booking.
    result = await db.execute(
        update(AdvisorSlot)
        .where(
            AdvisorSlot.id == slot_id,
            AdvisorSlot.status == AdvisorSlotStatus.OPEN,
            AdvisorSlot.starts_at > datetime.now(timezone.utc),
        )
        .values(status=AdvisorSlotStatus.BOOKED)
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This slot is no longer available")
    await db.refresh(slot)

    enquiry = AdvisorEnquiry(
        slot_id=slot.id,
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        message=payload.message,
    )
    db.add(enquiry)
    await db.commit()
    await db.refresh(enquiry)

    sync_google_contact("advisor_enquiry", enquiry.name, enquiry.email, enquiry.phone)

    notify_email = await get_notify_email(db)
    calendar_settings = await get_calendar_settings(db)
    attendee_emails = [enquiry.email] + ([notify_email] if notify_email else [])
    if calendar_settings and calendar_settings.cc_email:
        attendee_emails.append(calendar_settings.cc_email)
    attendee_emails = list(dict.fromkeys(attendee_emails))  # de-dupe, preserve order

    title_template = calendar_settings.advisor_event_title if calendar_settings else DEFAULT_ADVISOR_EVENT_TITLE
    summary = render_template(title_template, {"name": enquiry.name, "advisor_name": slot.advisor_name or ""})
    event = await create_meet_event(
        db,
        source="advisor_enquiry",
        summary=summary,
        description=enquiry.message or "",
        starts_at=slot.starts_at,
        ends_at=slot.ends_at,
        attendee_emails=attendee_emails,
    )
    meet_link = None
    if event is not None:
        enquiry.google_event_id, enquiry.google_meet_link = event
        meet_link = enquiry.google_meet_link
        await db.commit()

    slot_time = slot.starts_at.strftime("%A, %d %b %Y at %I:%M %p UTC")
    if notify_email:
        trigger_email(
            "advisor_enquiry_received",
            notify_email,
            {
                "name": enquiry.name,
                "email": enquiry.email,
                "phone": enquiry.phone,
                "message": enquiry.message or "",
                "slot_time": slot_time,
                "meet_link": meet_link or "",
            },
        )
    trigger_email(
        "advisor_enquiry_confirmed",
        enquiry.email,
        {"name": enquiry.name, "slot_time": slot_time, "meet_link": meet_link or ""},
    )

    return _enquiry_read(enquiry, slot.starts_at)


# --- Admin: recurring weekly availability for the shared pool ---


@router.post(
    "/admin/advisor-availability-rules",
    response_model=AdvisorAvailabilityRuleRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_advisor_availability_rule(
    payload: AdvisorAvailabilityRuleCreate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdvisorAvailabilityRuleRead:
    rule = AdvisorAvailabilityRule(
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
        slot_duration_minutes=payload.slot_duration_minutes,
        advisor_name=payload.advisor_name,
    )
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    await generate_advisor_slots(db)
    return AdvisorAvailabilityRuleRead.model_validate(rule)


@router.get("/admin/advisor-availability-rules", response_model=list[AdvisorAvailabilityRuleRead])
async def list_advisor_availability_rules(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[AdvisorAvailabilityRuleRead]:
    rules = await db.scalars(
        select(AdvisorAvailabilityRule).order_by(
            AdvisorAvailabilityRule.day_of_week, AdvisorAvailabilityRule.start_time
        )
    )
    return [AdvisorAvailabilityRuleRead.model_validate(r) for r in rules]


@router.patch("/admin/advisor-availability-rules/{rule_id}", response_model=AdvisorAvailabilityRuleRead)
async def update_advisor_availability_rule(
    rule_id: UUID,
    payload: AdvisorAvailabilityRuleUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdvisorAvailabilityRuleRead:
    rule = await db.get(AdvisorAvailabilityRule, rule_id)
    if rule is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found")
    rule.is_active = payload.is_active
    await db.commit()
    await db.refresh(rule)
    if rule.is_active:
        await generate_advisor_slots(db)
    return AdvisorAvailabilityRuleRead.model_validate(rule)


@router.delete("/admin/advisor-availability-rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_advisor_availability_rule(
    rule_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    rule = await db.get(AdvisorAvailabilityRule, rule_id)
    if rule is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found")
    await db.delete(rule)
    await db.commit()
