from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, model_validator

from app.models.certificate import Certificate, CertificateStatus

CertificateKind = Literal["COURSE", "PROGRAM"]


def _kind_and_slug(certificate: Certificate) -> tuple[CertificateKind, str | None]:
    if certificate.course_id is not None:
        return "COURSE", certificate.course.slug if certificate.course else None
    return "PROGRAM", certificate.classroom.slug if certificate.classroom else None


class CertificateRead(BaseModel):
    id: UUID
    kind: CertificateKind
    course_id: UUID | None
    classroom_id: UUID | None
    slug: str | None
    title: str
    certificate_number: str
    status: CertificateStatus
    # Relative frontend path -- the storage account has anonymous blob access
    # disabled, so this points at a backend route that streams the PDF
    # through account credentials instead of a (non-functional) direct URL.
    download_url: str
    issued_at: datetime

    @classmethod
    def from_certificate(cls, certificate: Certificate) -> "CertificateRead":
        kind, slug = _kind_and_slug(certificate)
        return cls(
            id=certificate.id,
            kind=kind,
            course_id=certificate.course_id,
            classroom_id=certificate.classroom_id,
            slug=slug,
            title=certificate.title,
            certificate_number=certificate.certificate_number,
            status=certificate.status,
            download_url=f"/api/certificates/{certificate.id}/download",
            issued_at=certificate.issued_at,
        )


class CertificateAdminRead(CertificateRead):
    user_id: UUID
    user_name: str
    user_email: str

    @classmethod
    def from_certificate(cls, certificate: Certificate) -> "CertificateAdminRead":
        kind, slug = _kind_and_slug(certificate)
        return cls(
            id=certificate.id,
            kind=kind,
            course_id=certificate.course_id,
            classroom_id=certificate.classroom_id,
            slug=slug,
            title=certificate.title,
            certificate_number=certificate.certificate_number,
            status=certificate.status,
            download_url=f"/api/certificates/{certificate.id}/download",
            issued_at=certificate.issued_at,
            user_id=certificate.user_id,
            user_name=certificate.user.name,
            user_email=certificate.user.email,
        )


class CertificateVerifyRead(BaseModel):
    valid: bool
    certificate_number: str
    recipient_name: str
    title: str
    kind: CertificateKind
    issued_at: datetime
    download_url: str
    # Course/program slug, for the "Take this course free" link on the
    # public verify page that LinkedIn shares point at.
    slug: str | None = None

    @classmethod
    def from_certificate(cls, certificate: Certificate) -> "CertificateVerifyRead":
        kind, slug = _kind_and_slug(certificate)
        return cls(
            valid=certificate.status == CertificateStatus.ISSUED,
            certificate_number=certificate.certificate_number,
            recipient_name=certificate.recipient_name,
            title=certificate.title,
            kind=kind,
            issued_at=certificate.issued_at,
            download_url=f"/api/certificates/verify/{certificate.certificate_number}/download",
            slug=slug,
        )


class CertificateStatusUpdate(BaseModel):
    status: CertificateStatus


class CertificateIssueRequest(BaseModel):
    user_id: UUID | None = None
    email: EmailStr | None = None
    course_id: UUID | None = None
    classroom_id: UUID | None = None

    @model_validator(mode="after")
    def _exactly_one_identifier_and_target(self) -> "CertificateIssueRequest":
        if (self.user_id is None) == (self.email is None):
            raise ValueError("Provide exactly one of user_id or email")
        if (self.course_id is None) == (self.classroom_id is None):
            raise ValueError("Provide exactly one of course_id or classroom_id")
        return self
