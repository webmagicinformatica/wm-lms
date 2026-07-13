import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.classroom import Classroom
    from app.models.course import Course
    from app.models.user import User


class CertificateStatus(str, enum.Enum):
    ISSUED = "ISSUED"
    REVOKED = "REVOKED"


class Certificate(Base):
    """Awarded once a student finishes every lesson in a Course, or every
    course in a Classroom (a "Program" bundle -- see Classroom's docstring).
    Exactly one of course_id/classroom_id is set. Revoking sets status
    instead of deleting the row, so the lazy issuance check in
    app/services/certificate.py (which only issues when no row exists yet)
    doesn't immediately re-award a certificate an admin just pulled."""

    __tablename__ = "certificates"
    __table_args__ = (
        Index(
            "uq_certificate_user_course",
            "user_id",
            "course_id",
            unique=True,
            postgresql_where="course_id IS NOT NULL",
        ),
        Index(
            "uq_certificate_user_classroom",
            "user_id",
            "classroom_id",
            unique=True,
            postgresql_where="classroom_id IS NOT NULL",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    course_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("courses.id"), nullable=True)
    classroom_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("classrooms.id"), nullable=True
    )
    certificate_number: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    # Snapshots of the recipient/title at issuance time so the certificate
    # stays correct even if the user is later renamed or the course/classroom
    # is retitled.
    recipient_name: Mapped[str] = mapped_column(String(255))
    title: Mapped[str] = mapped_column(String(255))
    status: Mapped[CertificateStatus] = mapped_column(
        Enum(CertificateStatus, name="certificate_status"), default=CertificateStatus.ISSUED
    )
    pdf_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    issued_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship()
    course: Mapped["Course | None"] = relationship()
    classroom: Mapped["Classroom | None"] = relationship()
