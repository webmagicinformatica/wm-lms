import csv
import io

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.rate_limit import rate_limit
from app.core.csv_export import csv_cell
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.newsletter import NewsletterSubscriber
from app.models.user import Role, User
from app.schemas.newsletter import NewsletterSubscribeCreate, NewsletterSubscriberRead

router = APIRouter(prefix="/api", tags=["newsletter"])

EXPORT_ROW_LIMIT = 50_000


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


def _subscribers_query(q: str | None):
    query = select(NewsletterSubscriber)
    if q:
        query = query.where(NewsletterSubscriber.email.ilike(contains_pattern(q), escape=LIKE_ESCAPE))
    return query


@router.get("/admin/newsletter/subscribers", response_model=Page[NewsletterSubscriberRead])
async def list_newsletter_subscribers(
    q: str | None = Query(default=None, description="Search by email"),
    page_params: PageParams = Depends(),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[NewsletterSubscriberRead]:
    query = _subscribers_query(q).order_by(NewsletterSubscriber.subscribed_at.desc(), NewsletterSubscriber.id)
    subscribers, total = await paginate_scalars(db, query, page_params)
    return Page[NewsletterSubscriberRead](
        items=[NewsletterSubscriberRead.model_validate(s) for s in subscribers],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.get("/admin/newsletter/subscribers/export.csv")
async def export_newsletter_subscribers_csv(
    q: str | None = Query(default=None),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    query = _subscribers_query(q).order_by(NewsletterSubscriber.subscribed_at.desc()).limit(EXPORT_ROW_LIMIT)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Email", "Subscribed at (UTC)"])
    for subscriber in await db.scalars(query):
        writer.writerow([csv_cell(subscriber.email), subscriber.subscribed_at.strftime("%Y-%m-%d %H:%M")])
    return Response(
        content="\ufeff" + buffer.getvalue(),  # BOM so Excel reads UTF-8 correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="newsletter-subscribers.csv"'},
    )
