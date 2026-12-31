import logging
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import client_ip, rate_limit
from app.database import get_db
from app.models.contact_message import ContactMessage
from app.schemas.contact_message import ContactMessageCreate, ContactMessageRead
from app.services.captcha import verify_turnstile
from app.services.google_contacts import sync_google_contact
from app.services.mailer import get_notify_email, trigger_email

log = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["contact"])


@router.post(
    "/contact",
    response_model=ContactMessageRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("contact", 10, 3600))],
)
async def submit_contact_message(
    payload: ContactMessageCreate, request: Request, db: AsyncSession = Depends(get_db)
) -> ContactMessage | ContactMessageRead:
    """Public. No auth required -- anyone can reach us from the marketing site.

    CF-01 spam guard: a filled hidden trap field gets a normal-looking reply but
    nothing is saved or emailed (so the bot doesn't learn to skip it), and when
    Turnstile is configured a missing or bad CAPTCHA token is refused.
    """
    if payload.leave_blank and payload.leave_blank.strip():
        log.info("Contact form trap field filled; dropped message from %s (%s)", payload.email, client_ip(request))
        return ContactMessageRead(
            id=uuid4(),
            name=payload.name,
            email=payload.email,
            message=payload.message,
            created_at=datetime.now(timezone.utc),
        )
    if not await verify_turnstile(payload.captcha_token, client_ip(request), action="contact"):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Please complete the \"I'm not a robot\" check and send again.",
        )
    message = ContactMessage(name=payload.name, email=payload.email, message=payload.message)
    db.add(message)
    await db.commit()
    await db.refresh(message)

    sync_google_contact("contact_form", message.name, message.email, None)

    notify_email = await get_notify_email(db)
    if notify_email:
        trigger_email(
            "contact_form_received",
            notify_email,
            {"sender_name": message.name, "sender_email": message.email, "message": message.message},
        )

    return message
