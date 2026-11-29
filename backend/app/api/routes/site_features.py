from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.site_features import SiteFeatures
from app.models.user import Role, User
from app.core.public_cache import cached, invalidate
from app.schemas.site_features import SiteFeaturesRead, SiteFeaturesUpdate
from app.services.site_features import get_site_features

router = APIRouter(prefix="/api", tags=["site-features"])


@router.get("/admin/site-features", response_model=SiteFeaturesRead)
async def get_admin_site_features(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> SiteFeatures:
    return await get_site_features(db)


@router.put("/admin/site-features", response_model=SiteFeaturesRead)
async def update_site_features(
    payload: SiteFeaturesUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SiteFeatures:
    features = await get_site_features(db)
    features.live_training_enabled = payload.live_training_enabled
    features.subscriptions_enabled = payload.subscriptions_enabled
    features.all_courses_free = payload.all_courses_free
    features.lesson_discussions_enabled = payload.lesson_discussions_enabled
    features.ai_assistant_enabled = payload.ai_assistant_enabled
    features.premium_enabled = payload.premium_enabled
    if payload.premium_monthly_price and payload.premium_monthly_price > 0:
        features.premium_monthly_price = payload.premium_monthly_price
    if payload.premium_yearly_price and payload.premium_yearly_price > 0:
        features.premium_yearly_price = payload.premium_yearly_price
    await db.commit()
    invalidate("site-features")
    return features


@router.get("/public/site-features", response_model=SiteFeaturesRead)
async def get_public_site_features(db: AsyncSession = Depends(get_db)) -> SiteFeaturesRead:
    async def load() -> SiteFeaturesRead:
        return SiteFeaturesRead.model_validate(await get_site_features(db))

    return await cached("site-features", load)
