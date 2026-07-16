from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import require_role
from app.database import get_db
from app.models.gmail_oauth import GmailOAuthSettings
from app.models.user import Role, User
from app.schemas.gmail_oauth import GmailOAuthAuthorizeUrlRead, GmailOAuthSettingsUpdate, GmailOAuthStatusRead
from app.services.gmail_oauth import build_authorize_url, complete_oauth_connection, consume_oauth_state, create_oauth_state

router = APIRouter(prefix="/api/admin/gmail", tags=["admin-gmail"])


async def _get_settings_row(db: AsyncSession) -> GmailOAuthSettings | None:
    return await db.scalar(select(GmailOAuthSettings).limit(1))


def _to_status_read(settings: GmailOAuthSettings | None) -> GmailOAuthStatusRead:
    if settings is None or not settings.encrypted_refresh_token:
        return GmailOAuthStatusRead(connected=False, connected_email="", is_active=False)
    return GmailOAuthStatusRead(
        connected=True,
        connected_email=settings.connected_email,
        from_name=settings.from_name,
        is_active=settings.is_active,
        updated_at=settings.updated_at,
    )


@router.get("", response_model=GmailOAuthStatusRead)
async def get_status(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> GmailOAuthStatusRead:
    return _to_status_read(await _get_settings_row(db))


@router.post("/authorize-url", response_model=GmailOAuthAuthorizeUrlRead)
async def get_authorize_url(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> GmailOAuthAuthorizeUrlRead:
    app_settings = get_settings()
    if not app_settings.google_gmail_client_id or not app_settings.google_gmail_client_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gmail send is not configured",
        )
    state = await create_oauth_state(db)
    return GmailOAuthAuthorizeUrlRead(url=build_authorize_url(state))


@router.get("/callback")
async def oauth_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: AsyncSession = Depends(get_db),
) -> RedirectResponse:
    """Public -- Google redirects the admin's browser here directly (a plain
    navigation, no Bearer header), so the single-use `state` row created by
    /authorize-url is the authorization boundary instead of require_role."""
    frontend_url = get_settings().frontend_base_url.rstrip("/")
    target = f"{frontend_url}/admin/gmail"

    if error:
        return RedirectResponse(f"{target}?error={error}")
    if not code or not state or not await consume_oauth_state(db, state):
        return RedirectResponse(f"{target}?error=Invalid+or+expired+connection+request")

    try:
        await complete_oauth_connection(db, code)
    except Exception as exc:
        return RedirectResponse(f"{target}?error={str(exc)[:200]}")

    return RedirectResponse(f"{target}?success=Gmail+account+connected")


@router.patch("", response_model=GmailOAuthStatusRead)
async def update_settings(
    payload: GmailOAuthSettingsUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> GmailOAuthStatusRead:
    settings = await _get_settings_row(db)
    if settings is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No Gmail account connected")
    settings.is_active = payload.is_active
    settings.from_name = payload.from_name
    await db.commit()
    await db.refresh(settings)
    return _to_status_read(settings)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def disconnect(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    settings = await _get_settings_row(db)
    if settings is not None:
        await db.delete(settings)
        await db.commit()
