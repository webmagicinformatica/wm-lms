from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.contact_message import ContactMessage
from app.schemas.contact_message import ContactMessageCreate, ContactMessageRead
from app.services.google_contacts import sync_google_contact
from app.services.mailer import get_notify_email, trigger_email

router = APIRouter(prefix="/api", tags=["contact"])


@router.post(
    "/contact",
    response_model=ContactMessageRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("contact", 10, 3600))],
)
async def submit_contact_message(
    payload: ContactMessageCreate, db: AsyncSession = Depends(get_db)
) -> ContactMessage:
    """Public. No auth required -- anyone can reach us from the marketing site."""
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
