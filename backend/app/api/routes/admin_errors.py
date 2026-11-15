from fastapi import APIRouter, Depends, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.error_log import AppErrorLog
from app.models.user import Role, User
from app.schemas.error_log import AppErrorLogRead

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


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def clear_errors(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    await db.execute(delete(AppErrorLog))
    await db.commit()
