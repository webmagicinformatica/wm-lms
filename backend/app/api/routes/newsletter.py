from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.newsletter import NewsletterSubscriber
from app.models.user import Role, User
from app.schemas.newsletter import NewsletterSubscribeCreate, NewsletterSubscriberRead

router = APIRouter(prefix="/api", tags=["newsletter"])


@router.post(
    "/newsletter/subscribe",
    response_model=NewsletterSubscriberRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("newsletter", 20, 3600))],
)
async def subscribe_to_newsletter(
    payload: NewsletterSubscribeCreate, db: AsyncSession = Depends(get_db)
) -> NewsletterSubscriber:
    """Public. No auth required. Idempotent -- resubscribing with the same
    email just returns the existing row instead of erroring."""
    email = payload.email.lower()
    existing = await db.scalar(select(NewsletterSubscriber).where(NewsletterSubscriber.email == email))
    if existing is not None:
        return existing

    subscriber = NewsletterSubscriber(email=email)
    db.add(subscriber)
    await db.commit()
    await db.refresh(subscriber)
    return subscriber


@router.get("/admin/newsletter/subscribers", response_model=list[NewsletterSubscriberRead])
async def list_newsletter_subscribers(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[NewsletterSubscriber]:
    query = select(NewsletterSubscriber).order_by(NewsletterSubscriber.subscribed_at.desc())
    return list(await db.scalars(query))
