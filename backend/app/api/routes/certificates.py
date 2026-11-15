from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user, require_role
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.certificate import Certificate, CertificateStatus
from app.models.classroom import Classroom
from app.models.course import Course
from app.models.user import Role, User
from app.schemas.certificate import (
    CertificateAdminRead,
    CertificateIssueRequest,
    CertificateRead,
    CertificateStatusUpdate,
    CertificateVerifyRead,
)
from app.services.certificate import (
    admin_issue_certificate,
    backfill_certificates_for_user,
    certificate_pdf_blob_name,
)
from app.services.rewards import award_progress_rewards
from app.services.storage import download_bytes

router = APIRouter(prefix="/api", tags=["certificates"])

DETAIL_OPTIONS = (selectinload(Certificate.course), selectinload(Certificate.classroom))


@router.get("/student/certificates", response_model=list[CertificateRead])
async def list_my_certificates(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[Certificate]:
    if await backfill_certificates_for_user(db, user):
        # A certificate was just issued -- that's the event that can earn a
        # CERTIFICATES_EARNED / COURSES_COMPLETED milestone.
        await award_progress_rewards(db, user, achievements=False)
    certificates = list(
        await db.scalars(
            select(Certificate)
            .where(Certificate.user_id == user.id)
            .order_by(Certificate.issued_at.desc())
            .options(*DETAIL_OPTIONS)
        )
    )
    return [CertificateRead.from_certificate(c) for c in certificates]


@router.get("/certificates/verify/{certificate_number}", response_model=CertificateVerifyRead)
async def verify_certificate(certificate_number: str, db: AsyncSession = Depends(get_db)) -> CertificateVerifyRead:
    certificate = await db.scalar(
        select(Certificate)
        .where(Certificate.certificate_number == certificate_number)
        .options(*DETAIL_OPTIONS)
    )
    if certificate is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    return CertificateVerifyRead.from_certificate(certificate)


def _pdf_response(certificate_id: UUID, certificate_number: str) -> Response:
    pdf_bytes = download_bytes(certificate_pdf_blob_name(certificate_id))
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{certificate_number}.pdf"'},
    )


@router.get("/certificates/{certificate_id}/download")
async def download_certificate(
    certificate_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    certificate = await db.get(Certificate, certificate_id)
    if certificate is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    is_owner = certificate.user_id == user.id
    if not is_owner and user.role != Role.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your certificate")
    if is_owner and certificate.status != CertificateStatus.ISSUED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    return _pdf_response(certificate.id, certificate.certificate_number)


@router.get("/certificates/verify/{certificate_number}/download")
async def download_certificate_by_number(
    certificate_number: str, db: AsyncSession = Depends(get_db)
) -> Response:
    certificate = await db.scalar(select(Certificate).where(Certificate.certificate_number == certificate_number))
    if certificate is None or certificate.status != CertificateStatus.ISSUED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    return _pdf_response(certificate.id, certificate.certificate_number)


@router.get("/admin/certificates", response_model=Page[CertificateAdminRead])
async def list_certificates_admin(
    page_params: PageParams = Depends(),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[CertificateAdminRead]:
    query = (
        select(Certificate)
        .order_by(Certificate.issued_at.desc(), Certificate.id)
        .options(*DETAIL_OPTIONS, selectinload(Certificate.user))
    )
    certificates, total = await paginate_scalars(db, query, page_params)
    return Page[CertificateAdminRead](
        items=[CertificateAdminRead.from_certificate(c) for c in certificates],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.patch("/admin/certificates/{certificate_id}", response_model=CertificateAdminRead)
async def update_certificate_status(
    certificate_id: UUID,
    payload: CertificateStatusUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Certificate:
    certificate = await db.get(Certificate, certificate_id, options=(*DETAIL_OPTIONS, selectinload(Certificate.user)))
    if certificate is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    reinstated = certificate.status != CertificateStatus.ISSUED and payload.status == CertificateStatus.ISSUED
    certificate.status = payload.status
    await db.commit()
    if reinstated:
        await award_progress_rewards(db, certificate.user, achievements=False)
    await db.refresh(certificate, attribute_names=["course", "classroom", "user"])
    return CertificateAdminRead.from_certificate(certificate)


@router.delete("/admin/certificates/{certificate_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_certificate(
    certificate_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    certificate = await db.get(Certificate, certificate_id)
    if certificate is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    # Unlike revoking (a status flip), this removes the row entirely, so the
    # lazy issuance check in app/services/certificate.py will re-award a
    # fresh certificate next time it runs for this user/course-or-classroom.
    await db.delete(certificate)
    await db.commit()


@router.post(
    "/admin/certificates/issue", response_model=CertificateAdminRead, status_code=status.HTTP_201_CREATED
)
async def issue_certificate_manually(
    payload: CertificateIssueRequest,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Certificate:
    if payload.user_id is not None:
        target_user = await db.get(User, payload.user_id)
    else:
        target_user = await db.scalar(select(User).where(User.email == payload.email))
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    course = classroom = None
    if payload.course_id is not None:
        course = await db.get(Course, payload.course_id)
        if course is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    else:
        classroom = await db.get(Classroom, payload.classroom_id)
        if classroom is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")

    certificate = await admin_issue_certificate(db, target_user, course=course, classroom=classroom)
    await award_progress_rewards(db, target_user, achievements=False)
    await db.refresh(certificate, attribute_names=["course", "classroom", "user"])
    return CertificateAdminRead.from_certificate(certificate)
