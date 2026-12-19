"""Admin > Settings > Integrations (P10-11): machine tokens by scope. Only the
"content" scope exists so far (wm-content loading courses through
/api/content-library). A new token is shown once; only its sha256 is kept."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.service_token import ServiceToken
from app.models.user import Role, User
from app.schemas.content_library import ServiceTokenCreated, ServiceTokenRead
from app.services import service_tokens

router = APIRouter(prefix="/api/admin/service-tokens", tags=["service-tokens"])
Admin = Depends(require_role(Role.ADMIN))


def _scope(scope: str) -> str:
    if scope not in service_tokens.SCOPES:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown token scope")
    return scope


async def _read(db: AsyncSession, scope: str, row: ServiceToken | None) -> ServiceTokenRead:
    label = service_tokens.SCOPES[scope][0]
    if row is None:
        return ServiceTokenRead(scope=scope, label=label, has_token=False)
    name = await db.scalar(select(User.name).where(User.id == row.created_by)) if row.created_by else None
    return ServiceTokenRead(
        scope=scope, label=label, has_token=True, hint=row.hint, created_at=row.created_at,
        created_by_name=name, last_used_at=row.last_used_at,
    )


@router.get("", response_model=list[ServiceTokenRead])
async def list_tokens(_: User = Admin, db: AsyncSession = Depends(get_db)) -> list[ServiceTokenRead]:
    rows = {r.scope: r for r in await db.scalars(select(ServiceToken))}
    return [await _read(db, scope, rows.get(scope)) for scope in service_tokens.SCOPES]


@router.post("/{scope}", response_model=ServiceTokenCreated)
async def create_token(scope: str, user: User = Admin, db: AsyncSession = Depends(get_db)) -> ServiceTokenCreated:
    """A new token for the scope, shown once. It replaces the old one, which stops working straight away."""
    scope = _scope(scope)
    user_id = user.id
    row, token = await service_tokens.rotate(db, scope, user_id)
    read = await _read(db, scope, row)
    return ServiceTokenCreated(**read.model_dump(), token=token)


@router.delete("/{scope}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_token(scope: str, _: User = Admin, db: AsyncSession = Depends(get_db)) -> None:
    await service_tokens.revoke(db, _scope(scope))
