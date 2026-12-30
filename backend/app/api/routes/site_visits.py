from fastapi import APIRouter, Depends, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import client_ip, rate_limit
from app.database import get_db
from app.services.site_visits import record_visit

router = APIRouter(prefix="/api", tags=["site-visits"])


class VisitIn(BaseModel):
    path: str = Field(default="/", max_length=500)
    referrer: str | None = Field(default="", max_length=500)
    # navigator.webdriver: the browser says it is driven by automation (TR-01).
    automated: bool = False


@router.post(
    "/public/visit",
    status_code=status.HTTP_204_NO_CONTENT,
    # Generous: a busy reader opens many pages; this only stops inflation.
    dependencies=[Depends(rate_limit("visit", 600, 3600))],
)
async def post_visit(payload: VisitIn, request: Request, db: AsyncSession = Depends(get_db)) -> None:
    """Counts a page view (see app.services.site_visits). The frontend's
    /api/visit route forwards the visitor's IP in X-Visitor-IP."""
    ip = request.headers.get("x-visitor-ip") or client_ip(request)
    await record_visit(
        db,
        ip=ip,
        user_agent=request.headers.get("user-agent", ""),
        path=payload.path,
        referrer=payload.referrer or "",
        automated=payload.automated,
    )
