from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.error_log import AppErrorLog
from app.models.user import Role, User
from app.schemas.error_log import AppErrorLogRead, ClearErrorsResult
from app.services.error_log import MAX_DAY, MIN_DAY, clear_errors_before, count_errors_before

router = APIRouter(prefix="/api/admin/errors", tags=["admin-errors"])


@router.get("", response_model=Page[AppErrorLogRead])
async def list_errors(
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[AppErrorLogRead]:
    query = select(AppErrorLog).order_by(AppErrorLog.created_at.desc(), AppErrorLog.id)
    errors, total = await paginate_scalars(db, query, page_params)
    return Page[AppErrorLogRead](
        items=[AppErrorLogRead.model_validate(e) for e in errors],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.get("/count", response_model=ClearErrorsResult)
async def count_errors(
    before: date | None = Query(None, ge=MIN_DAY, le=MAX_DAY, description="India date; rows logged before this day starts"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ClearErrorsResult:
    """How many rows "Clear errors before" would delete (for the confirm)."""
    return ClearErrorsResult(count=await count_errors_before(db, before), before=before)


@router.delete("", response_model=ClearErrorsResult)
async def clear_errors(
    before: date | None = Query(None, ge=MIN_DAY, le=MAX_DAY, description="India date; omit to clear the whole log"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ClearErrorsResult:
    """Clears the error log: rows logged before the start of `before` (India
    time), or every row when it's omitted. Returns how many were deleted."""
    deleted = await clear_errors_before(db, before)
    await db.commit()
    return ClearErrorsResult(count=deleted, before=before)
