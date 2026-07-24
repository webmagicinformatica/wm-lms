from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.catalog_settings import CatalogSettings
from app.models.user import Role, User
from app.schemas.catalog_settings import CatalogSettingsRead, CatalogSettingsUpdate

router = APIRouter(prefix="/api", tags=["catalog-settings"])


async def _get_settings(db: AsyncSession) -> CatalogSettings:
    settings = await db.scalar(select(CatalogSettings).limit(1))
    if settings is None:
        settings = CatalogSettings()
        db.add(settings)
        await db.commit()
        settings = await db.scalar(select(CatalogSettings).limit(1))
    return settings


@router.get("/admin/catalog-settings", response_model=CatalogSettingsRead)
async def get_admin_catalog_settings(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> CatalogSettings:
    return await _get_settings(db)


@router.put("/admin/catalog-settings", response_model=CatalogSettingsRead)
async def update_catalog_settings(
    payload: CatalogSettingsUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> CatalogSettings:
    settings = await _get_settings(db)
    settings.courses_page_size = payload.courses_page_size
    await db.commit()
    return settings


@router.get("/public/catalog-settings", response_model=CatalogSettingsRead)
async def get_public_catalog_settings(db: AsyncSession = Depends(get_db)) -> CatalogSettings:
    return await _get_settings(db)
