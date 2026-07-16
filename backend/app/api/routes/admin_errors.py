from fastapi import APIRouter, Depends, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.error_log import AppErrorLog
from app.models.user import Role, User
from app.schemas.error_log import AppErrorLogRead

router = APIRouter(prefix="/api/admin/errors", tags=["admin-errors"])


@router.get("", response_model=list[AppErrorLogRead])
async def list_errors(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[AppErrorLog]:
    return list(
        await db.scalars(select(AppErrorLog).order_by(AppErrorLog.created_at.desc()).limit(200))
    )


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def clear_errors(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    await db.execute(delete(AppErrorLog))
    await db.commit()
