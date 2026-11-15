from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.database import get_db
from app.models.google_calendar import GoogleCalendarSettings, GoogleCalendarSyncLog, GoogleCalendarSyncStatus
from app.models.user import Role, User
from app.schemas.google_calendar import (
    GoogleCalendarAuthorizeUrlRead,
    GoogleCalendarSettingsUpdate,
    GoogleCalendarStatusRead,
    GoogleCalendarSyncLogPage,
    GoogleCalendarSyncLogRead,
)
from app.services.google_calendar import (
    build_authorize_url,
    complete_oauth_connection,
    consume_oauth_state,
    create_oauth_state,
)

router = APIRouter(prefix="/api/admin/google-calendar", tags=["admin-google-calendar"])


async def _get_settings_row(db: AsyncSession) -> GoogleCalendarSettings | None:
    return await db.scalar(select(GoogleCalendarSettings).limit(1))


def _to_status_read(settings: GoogleCalendarSettings | None) -> GoogleCalendarStatusRead:
    if settings is None or not settings.encrypted_refresh_token:
        return GoogleCalendarStatusRead(connected=False, connected_email="", is_active=False)
    return GoogleCalendarStatusRead(
        connected=True,
        connected_email=settings.connected_email,
        is_active=settings.is_active,
        cc_email=settings.cc_email,
        instructor_event_title=settings.instructor_event_title,
        advisor_event_title=settings.advisor_event_title,
        updated_at=settings.updated_at,
    )


@router.get("", response_model=GoogleCalendarStatusRead)
async def get_status(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> GoogleCalendarStatusRead:
    return _to_status_read(await _get_settings_row(db))


@router.post("/authorize-url", response_model=GoogleCalendarAuthorizeUrlRead)
async def get_authorize_url(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> GoogleCalendarAuthorizeUrlRead:
    app_settings = get_settings()
    if not app_settings.google_calendar_client_id or not app_settings.google_calendar_client_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google Calendar sync is not configured",
        )
    state = await create_oauth_state(db)
    return GoogleCalendarAuthorizeUrlRead(url=build_authorize_url(state))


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
    target = f"{frontend_url}/admin/google-calendar"

    if error:
        return RedirectResponse(f"{target}?error={error}")
    if not code or not state or not await consume_oauth_state(db, state):
        return RedirectResponse(f"{target}?error=Invalid+or+expired+connection+request")

    try:
        await complete_oauth_connection(db, code)
    except Exception as exc:
        return RedirectResponse(f"{target}?error={str(exc)[:200]}")

    return RedirectResponse(f"{target}?success=Google+account+connected")


@router.patch("", response_model=GoogleCalendarStatusRead)
async def update_settings(
    payload: GoogleCalendarSettingsUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> GoogleCalendarStatusRead:
    settings = await _get_settings_row(db)
    if settings is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No Google account connected")
    settings.is_active = payload.is_active
    settings.cc_email = payload.cc_email or None
    settings.instructor_event_title = payload.instructor_event_title
    settings.advisor_event_title = payload.advisor_event_title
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


def _filter_logs(query, source: str | None, sync_status: GoogleCalendarSyncStatus | None, q: str | None):
    if source:
        query = query.where(GoogleCalendarSyncLog.source == source)
    if sync_status:
        query = query.where(GoogleCalendarSyncLog.status == sync_status)
    if q:
        pattern = contains_pattern(q)
        query = query.where(
            GoogleCalendarSyncLog.summary.ilike(pattern, escape=LIKE_ESCAPE)
            | GoogleCalendarSyncLog.attendees.ilike(pattern, escape=LIKE_ESCAPE)
        )
    return query


@router.get("/logs", response_model=GoogleCalendarSyncLogPage)
async def list_logs(
    source: str | None = Query(default=None, description="Filter by sync source"),
    status_filter: GoogleCalendarSyncStatus | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None, description="Search by summary or attendee email"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> GoogleCalendarSyncLogPage:
    total = await db.scalar(
        _filter_logs(select(func.count(GoogleCalendarSyncLog.id)), source, status_filter, q)
    ) or 0

    page_query = (
        _filter_logs(select(GoogleCalendarSyncLog), source, status_filter, q)
        .order_by(GoogleCalendarSyncLog.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list(await db.scalars(page_query))

    return GoogleCalendarSyncLogPage(items=items, total=total, page=page, page_size=page_size)
