from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.google_review import GoogleReview
from app.models.user import Role, User
from app.schemas.review import ReviewListRead, ReviewRead
from app.services.google_reviews import get_profile_url, sync_reviews_to_db

router = APIRouter(prefix="/api", tags=["reviews"])


@router.get("/reviews", response_model=ReviewListRead)
async def list_reviews(
    min_rating: int = Query(default=4, ge=1, le=5),
    limit: int = Query(default=5, ge=1, le=5),
    db: AsyncSession = Depends(get_db),
) -> ReviewListRead:
    """Public. Reads the DB snapshot refreshed monthly by the background
    sync job (see app.main's lifespan + services/google_reviews.py). Empty
    items list if nothing's been synced yet (e.g. GOOGLE_PLACES_API_KEY not
    configured)."""
    query = (
        select(GoogleReview)
        .where(GoogleReview.rating >= min_rating)
        .order_by(GoogleReview.review_time.desc().nulls_last())
        .limit(limit)
    )
    reviews = list(await db.scalars(query))
    return ReviewListRead(
        items=[ReviewRead.model_validate(r) for r in reviews],
        profile_url=get_profile_url(),
    )


@router.post("/admin/reviews/sync")
async def trigger_review_sync(
    user: User = Depends(require_role(Role.ADMIN)),
) -> dict[str, int]:
    """Manual on-demand refresh, for testing or if you don't want to wait
    for the monthly automatic sync. Same code path as the background job."""
    count = await sync_reviews_to_db()
    return {"synced": count}
