import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.google_review import GoogleReview
from app.models.user import Role, User
from app.schemas.review import (
    AdminReviewRead,
    GoogleReviewsStatusRead,
    ReviewCreate,
    ReviewListRead,
    ReviewRead,
)
from app.services.google_reviews import GoogleReviewsSyncError, get_profile_url, get_status, sync_reviews_to_db

router = APIRouter(prefix="/api", tags=["reviews"])


@router.get("/reviews", response_model=ReviewListRead)
async def list_reviews(
    min_rating: int = Query(default=4, ge=1, le=5),
    limit: int = Query(default=5, ge=1, le=5),
    db: AsyncSession = Depends(get_db),
) -> ReviewListRead:
    """Public. Reads the DB snapshot, refreshed on demand by an admin from
    /admin/google-reviews (see services/google_reviews.py). Empty items list
    if nothing's been synced yet (e.g. GOOGLE_PLACES_API_KEY not configured)."""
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


@router.get("/admin/reviews/status", response_model=GoogleReviewsStatusRead)
async def get_review_sync_status(
    user: User = Depends(require_role(Role.ADMIN)),
) -> GoogleReviewsStatusRead:
    return GoogleReviewsStatusRead(**await get_status())


@router.get("/admin/reviews", response_model=Page[AdminReviewRead])
async def list_all_reviews(
    page_params: PageParams = Depends(),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(Role.ADMIN)),
) -> Page[AdminReviewRead]:
    """Every stored review regardless of rating -- both synced-from-Google
    and admin-added manual ones -- so the admin page can show what's really
    in the table (the public /api/reviews endpoint filters by min_rating)."""
    query = select(GoogleReview).order_by(GoogleReview.review_time.desc().nulls_last(), GoogleReview.id)
    reviews, total = await paginate_scalars(db, query, page_params)
    return Page[AdminReviewRead](
        items=[AdminReviewRead.model_validate(r) for r in reviews],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.post("/admin/reviews", response_model=AdminReviewRead)
async def create_manual_review(
    payload: ReviewCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(Role.ADMIN)),
) -> AdminReviewRead:
    """Admin-authored review, e.g. a testimonial collected outside Google.
    Stored with source="manual" so a later Google sync won't overwrite it."""
    review = GoogleReview(
        author_name=payload.author_name,
        author_title=payload.author_title,
        author_company=payload.author_company,
        profile_photo_url=payload.profile_photo_url,
        rating=payload.rating,
        text=payload.text,
        relative_time_description=payload.relative_time_description,
        review_time=int(datetime.now(timezone.utc).timestamp()),
        source="manual",
    )
    db.add(review)
    await db.commit()
    await db.refresh(review)
    return AdminReviewRead.model_validate(review)


@router.delete("/admin/reviews/{review_id}", status_code=204)
async def delete_review(
    review_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(Role.ADMIN)),
) -> None:
    review = await db.get(GoogleReview, review_id)
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found")
    await db.delete(review)
    await db.commit()


@router.post("/admin/reviews/sync")
async def trigger_review_sync(
    user: User = Depends(require_role(Role.ADMIN)),
) -> dict[str, int]:
    """Manual on-demand refresh -- the only way reviews get synced (there is
    no background job)."""
    try:
        count = await sync_reviews_to_db()
    except GoogleReviewsSyncError as e:
        raise HTTPException(status_code=502, detail=f"Google Places API error: {e}") from e
    return {"synced": count}
