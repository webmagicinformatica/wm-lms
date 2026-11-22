from fastapi import APIRouter, Depends
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.models.site_content import FooterColumn, FooterLink, FooterSettings, MenuItem
from app.models.user import Role, User
from app.core.public_cache import cached, invalidate
from app.schemas.site_content import (
    FooterSettingsRead,
    FooterSettingsUpdate,
    SiteMenuRead,
    SiteMenuUpdate,
)

router = APIRouter(prefix="/api", tags=["site-content"])

MENU_QUERY = (
    select(MenuItem)
    .where(MenuItem.parent_id.is_(None))
    .order_by(MenuItem.order)
    .options(selectinload(MenuItem.children).selectinload(MenuItem.children))
)


async def _get_menu(db: AsyncSession) -> SiteMenuRead:
    items = list(await db.scalars(MENU_QUERY))
    return SiteMenuRead(items=items)


async def _replace_menu(db: AsyncSession, payload: SiteMenuUpdate) -> None:
    await db.execute(delete(MenuItem))
    for i, item in enumerate(payload.items):
        row = MenuItem(
            label=item.label, href=item.href, icon_key=item.icon_key, order=item.order or i
        )
        db.add(row)
        await db.flush()
        for j, child in enumerate(item.children):
            db.add(
                MenuItem(
                    parent_id=row.id,
                    label=child.label,
                    href=child.href,
                    icon_key=child.icon_key,
                    order=child.order or j,
                )
            )
    await db.commit()


@router.get("/admin/site-menu", response_model=SiteMenuRead)
async def get_admin_site_menu(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> SiteMenuRead:
    return await _get_menu(db)


@router.put("/admin/site-menu", response_model=SiteMenuRead)
async def update_site_menu(
    payload: SiteMenuUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SiteMenuRead:
    await _replace_menu(db, payload)
    invalidate("site-menu")
    return await _get_menu(db)


@router.get("/public/site-menu", response_model=SiteMenuRead)
async def get_public_site_menu(db: AsyncSession = Depends(get_db)) -> SiteMenuRead:
    return await cached("site-menu", lambda: _get_menu(db))


FOOTER_QUERY = select(FooterSettings).options(
    selectinload(FooterSettings.columns).selectinload(FooterColumn.links)
)


async def _get_footer(db: AsyncSession) -> FooterSettings:
    settings = await db.scalar(FOOTER_QUERY.limit(1))
    if settings is None:
        settings = FooterSettings(tagline="", copyright_text="")
        db.add(settings)
        await db.commit()
        settings = await db.scalar(FOOTER_QUERY.limit(1))
    return settings


@router.get("/admin/site-footer", response_model=FooterSettingsRead)
async def get_admin_site_footer(
    _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> FooterSettings:
    return await _get_footer(db)


@router.put("/admin/site-footer", response_model=FooterSettingsRead)
async def update_site_footer(
    payload: FooterSettingsUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> FooterSettings:
    """Reassigns settings.columns wholesale (same shortcut LeadForm.fields
    takes) rather than issuing raw delete() statements against the old rows --
    `_get_footer` above eager-loads the existing columns/links into the
    session, and with expire_on_commit=False a bulk delete() wouldn't refresh
    that already-populated collection, so a re-fetch after commit would still
    return the stale, pre-update rows."""
    settings = await _get_footer(db)
    settings.tagline = payload.tagline
    settings.copyright_text = payload.copyright_text
    settings.highlights = [h.model_dump() for h in payload.highlights]
    settings.newsletter_title = payload.newsletter_title
    settings.newsletter_description = payload.newsletter_description
    settings.stats = [s.model_dump() for s in payload.stats]
    settings.legal_links = [l.model_dump() for l in payload.legal_links]
    settings.social_links = [s.model_dump() for s in payload.social_links]
    settings.columns = [
        FooterColumn(
            title=col.title,
            order=col.order or i,
            links=[
                FooterLink(label=link.label, href=link.href, order=link.order or j)
                for j, link in enumerate(col.links)
            ],
        )
        for i, col in enumerate(payload.columns)
    ]
    await db.commit()
    invalidate("site-footer")
    return settings


@router.get("/public/site-footer", response_model=FooterSettingsRead)
async def get_public_site_footer(db: AsyncSession = Depends(get_db)) -> FooterSettingsRead:
    async def load() -> FooterSettingsRead:
        return FooterSettingsRead.model_validate(await _get_footer(db))

    return await cached("site-footer", load)
