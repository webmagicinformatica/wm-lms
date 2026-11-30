"""Get Premium click beacon and the admin Premium funnel (P6-03)."""

import re

from fastapi import APIRouter, Depends, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user_optional, require_role
from app.core.rate_limit import hit, rate_limit
from app.database import get_db
from app.models.premium_click import PremiumClick
from app.models.user import Role, User
from app.services.premium_funnel import anon_hash, build_funnel, normalize_source
from app.services.site_visits import is_bot, normalize_path

router = APIRouter(prefix="/api", tags=["premium-funnel"])

_ANON_ID = re.compile(r"^[A-Za-z0-9_-]{16,64}$")


class PremiumClickIn(BaseModel):
    from_: str = Field(default="", alias="from", max_length=100)
    path: str = Field(default="/", max_length=500)


@router.post(
    "/public/premium-click",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(rate_limit("premium-click", 60, 3600))],
)
async def record_premium_click(
    payload: PremiumClickIn,
    request: Request,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> None:
    """One Get Premium / Upgrade click. With a valid session: stored by user
    id. Otherwise (no session, or an expired one) by a hash of the random
    first-party id the frontend route keeps in a cookie and always sends
    (X-Anon-Id); without either, nothing is stored. X-Anon-Id can only come
    from the Next server: Caddy strips it from public API requests."""
    if is_bot(request.headers.get("x-client-ua") or request.headers.get("user-agent")):
        return
    anon = request.headers.get("x-anon-id", "")
    if user is None and not _ANON_ID.match(anon):
        return
    who = f"u:{user.id}" if user is not None else f"a:{anon}"
    # Per person as well as per IP: a stuck finger can't inflate a source.
    hit(f"premium-click:who:{who}", 20, 3600)
    db.add(
        PremiumClick(
            source=normalize_source(payload.from_),
            path=normalize_path(payload.path),
            user_id=user.id if user is not None else None,
            anon_hash=None if user is not None else anon_hash(anon),
        )
    )
    await db.commit()


@router.get("/admin/analytics/premium-funnel")
async def premium_funnel(
    days: int = Query(default=30),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    return await build_funnel(db, days)
