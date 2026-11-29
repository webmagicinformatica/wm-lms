from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import has_old_plan_premium_perks
from app.core.deps import get_current_user
from app.database import get_db
from app.models.user import Role, User
from app.schemas.upload import UploadRequest, UploadResponse
from app.services.storage import generate_upload_sas

router = APIRouter(prefix="/api/uploads", tags=["uploads"])


@router.post("/presign", response_model=UploadResponse)
async def presign_upload(
    payload: UploadRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UploadResponse:
    if payload.kind == "CV":
        if user.role not in (Role.STUDENT, Role.ADMIN):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Only students can upload a CV"
            )
        # Old-plan perk (open to everyone while old subscriptions are off;
        # otherwise a live PREMIUM subscription, which a Premium Career pass
        # also is), not the Premium Career rule.
        if not await has_old_plan_premium_perks(db, user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CV upload is a Premium subscription feature",
            )
    elif payload.kind == "AVATAR":
        if user.role not in (Role.STUDENT, Role.ADMIN):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only students can upload a profile photo",
            )
    elif user.role not in (Role.ADMIN, Role.INSTRUCTOR):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to perform this action",
        )

    upload_url, blob_url, expires_at = generate_upload_sas(payload.file_name)
    return UploadResponse(upload_url=upload_url, blob_url=blob_url, expires_at=expires_at)
