"""Newsletter (email updates) list helpers."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.newsletter import NewsletterSubscriber


async def ensure_newsletter_subscriber(db: AsyncSession, email: str) -> bool:
    """Adds the email to the newsletter list if it isn't there yet (the
    caller commits). Used when someone enrolls or presses "Notify me", so
    they hear about new courses. Returns True when it was added."""
    email = email.strip().lower()
    if not email:
        return False
    if await db.scalar(select(NewsletterSubscriber.id).where(NewsletterSubscriber.email == email)) is not None:
        return False
    db.add(NewsletterSubscriber(email=email))
    return True
