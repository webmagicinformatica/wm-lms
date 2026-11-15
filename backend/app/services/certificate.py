import io
import secrets
import string
from datetime import datetime
from uuid import UUID

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.certificate import Certificate, CertificateStatus
from app.models.classroom import Classroom, ClassroomCourse
from app.models.course import Course, Section, SectionLesson
from app.models.lesson_progress import LessonProgress
from app.models.user import User
from app.services.mailer import trigger_email
from app.services.storage import upload_bytes

_NUMBER_ALPHABET = string.ascii_uppercase + string.digits
_KIND_LABELS = {"COURSE": "Course", "PROGRAM": "Program"}


def _generate_certificate_number() -> str:
    suffix = "".join(secrets.choice(_NUMBER_ALPHABET) for _ in range(10))
    return f"WM-{suffix}"


async def _course_lesson_totals(db: AsyncSession, user_id: UUID, course_id: UUID) -> tuple[int, int]:
    """Returns (completed, total) distinct-lesson counts for one course, using the
    same join shape as StudentEnrollmentRead.from_enrollment's progress
    percent (app/schemas/enrollment.py) so "100% complete" means the same
    thing everywhere. Distinct lesson ids, because a lesson linked into two
    sections would otherwise count twice and push percent past 100."""
    total = await db.scalar(
        select(func.count(func.distinct(SectionLesson.lesson_id)))
        .join(Section, SectionLesson.section_id == Section.id)
        .where(Section.course_id == course_id)
    )
    completed = await db.scalar(
        select(func.count(func.distinct(LessonProgress.lesson_id)))
        .select_from(LessonProgress)
        .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(LessonProgress.user_id == user_id, Section.course_id == course_id)
    )
    return completed or 0, total or 0


async def is_course_complete(db: AsyncSession, user_id: UUID, course_id: UUID) -> bool:
    completed, total = await _course_lesson_totals(db, user_id, course_id)
    return total > 0 and completed >= total


async def is_classroom_complete(db: AsyncSession, user_id: UUID, classroom_id: UUID) -> bool:
    """A Classroom is this app's "Program" bundle (renamed from Program, see
    app/models/classroom.py) -- complete once every course in it is."""
    course_ids = list(
        await db.scalars(
            select(ClassroomCourse.course_id).where(ClassroomCourse.classroom_id == classroom_id)
        )
    )
    if not course_ids:
        return False
    for course_id in course_ids:
        if not await is_course_complete(db, user_id, course_id):
            return False
    return True


async def _existing_certificate(
    db: AsyncSession, user_id: UUID, *, course_id: UUID | None = None, classroom_id: UUID | None = None
) -> Certificate | None:
    query = select(Certificate).where(Certificate.user_id == user_id)
    query = query.where(Certificate.course_id == course_id) if course_id is not None else query.where(
        Certificate.classroom_id == classroom_id
    )
    return await db.scalar(query)


async def _unique_certificate_number(db: AsyncSession) -> str:
    while True:
        candidate = _generate_certificate_number()
        exists = await db.scalar(select(Certificate.id).where(Certificate.certificate_number == candidate))
        if exists is None:
            return candidate


def certificate_pdf_blob_name(certificate_id: UUID) -> str:
    """Shared by issuance (upload) and the download route (read-back) so the
    two always agree on where a certificate's PDF lives."""
    return f"certificates/{certificate_id}.pdf"


async def _issue(
    db: AsyncSession, user: User, *, kind: str, course_id: UUID | None, classroom_id: UUID | None, title: str
) -> Certificate:
    certificate = Certificate(
        user_id=user.id,
        course_id=course_id,
        classroom_id=classroom_id,
        certificate_number=await _unique_certificate_number(db),
        recipient_name=user.name,
        title=title,
    )
    db.add(certificate)
    await db.flush()
    pdf_bytes = render_certificate_pdf(
        kind=kind,
        recipient_name=user.name,
        title=title,
        certificate_number=certificate.certificate_number,
        issued_at=certificate.issued_at,
    )
    # The storage account has anonymous blob access disabled, so the URL
    # upload_bytes returns isn't browser-fetchable -- kept only as internal
    # metadata. Downloads go through GET /api/certificates/{id}/download
    # instead, which re-derives the same blob name and streams it back.
    certificate.pdf_url = upload_bytes(
        certificate_pdf_blob_name(certificate.id), pdf_bytes, "application/pdf"
    )
    await db.commit()
    await db.refresh(certificate, attribute_names=["course", "classroom"])

    verify_url = f"{get_settings().frontend_base_url.rstrip('/')}/certificates/verify/{certificate.certificate_number}"
    trigger_email(
        "certificate_issued",
        user.email,
        {
            "user_name": user.name,
            "title": title,
            "certificate_number": certificate.certificate_number,
            "verify_url": verify_url,
        },
    )

    return certificate


async def issue_course_certificate_if_eligible(
    db: AsyncSession, user: User, course: Course
) -> Certificate | None:
    """No-op (returns None) if a certificate row already exists for this
    (user, course) -- issued or revoked -- so a manual revoke by an admin
    isn't immediately undone by this lazily re-running. See Certificate's
    docstring. Also a no-op if the course has certificates turned off
    (Course.certificate_enabled) -- admins can still grant one manually via
    admin_issue_certificate below, which bypasses this."""
    if not course.certificate_enabled:
        return None
    if await _existing_certificate(db, user.id, course_id=course.id) is not None:
        return None
    if not await is_course_complete(db, user.id, course.id):
        return None
    return await _issue(db, user, kind="COURSE", course_id=course.id, classroom_id=None, title=course.title)


async def issue_classroom_certificate_if_eligible(
    db: AsyncSession, user: User, classroom: Classroom
) -> Certificate | None:
    if not classroom.certificate_enabled:
        return None
    if await _existing_certificate(db, user.id, classroom_id=classroom.id) is not None:
        return None
    if not await is_classroom_complete(db, user.id, classroom.id):
        return None
    return await _issue(
        db, user, kind="PROGRAM", course_id=None, classroom_id=classroom.id, title=classroom.title
    )


async def check_and_issue_for_course(db: AsyncSession, user: User, course_id: UUID) -> list[Certificate]:
    """Call right after a lesson in `course_id` is marked complete. Issues a
    course certificate if that push the course to 100%, then checks every
    Classroom ("Program") this course belongs to for the same."""
    issued: list[Certificate] = []
    course = await db.get(Course, course_id)
    if course is None:
        return issued

    course_cert = await issue_course_certificate_if_eligible(db, user, course)
    if course_cert is not None:
        issued.append(course_cert)

    classroom_ids = list(
        await db.scalars(select(ClassroomCourse.classroom_id).where(ClassroomCourse.course_id == course_id))
    )
    for classroom_id in classroom_ids:
        classroom = await db.get(Classroom, classroom_id)
        if classroom is None:
            continue
        classroom_cert = await issue_classroom_certificate_if_eligible(db, user, classroom)
        if classroom_cert is not None:
            issued.append(classroom_cert)
    return issued


async def backfill_certificates_for_user(db: AsyncSession, user: User) -> list[Certificate]:
    """Catches completions that happened before this feature existed (or
    lesson-progress rows written outside the normal PUT-progress flow, or a
    course that reached 100% because lessons were removed) -- run by
    app/scripts/backfill_rewards.py, never on a GET."""
    course_ids = set(
        await db.scalars(
            select(Section.course_id)
            .select_from(LessonProgress)
            .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
            .join(Section, Section.id == SectionLesson.section_id)
            .where(LessonProgress.user_id == user.id)
            .distinct()
        )
    )
    issued: list[Certificate] = []
    for course_id in course_ids:
        course = await db.get(Course, course_id)
        if course is None:
            continue
        cert = await issue_course_certificate_if_eligible(db, user, course)
        if cert is not None:
            issued.append(cert)

    if course_ids:
        classroom_ids = set(
            await db.scalars(
                select(ClassroomCourse.classroom_id).where(ClassroomCourse.course_id.in_(course_ids))
            )
        )
        for classroom_id in classroom_ids:
            classroom = await db.get(Classroom, classroom_id)
            if classroom is None:
                continue
            cert = await issue_classroom_certificate_if_eligible(db, user, classroom)
            if cert is not None:
                issued.append(cert)
    return issued


async def admin_issue_certificate(
    db: AsyncSession, user: User, *, course: Course | None = None, classroom: Classroom | None = None
) -> Certificate:
    """Admin override: issues immediately regardless of completion (e.g. for
    an instructor-led course/program not tracked via lesson checkboxes).
    Reinstates a previously revoked certificate instead of erroring on the
    unique (user, course|classroom) constraint."""
    course_id = course.id if course is not None else None
    classroom_id = classroom.id if classroom is not None else None
    existing = await _existing_certificate(db, user.id, course_id=course_id, classroom_id=classroom_id)
    if existing is not None:
        existing.status = CertificateStatus.ISSUED
        await db.commit()
        await db.refresh(existing)
        return existing

    kind = "COURSE" if course is not None else "PROGRAM"
    title = course.title if course is not None else classroom.title
    return await _issue(db, user, kind=kind, course_id=course_id, classroom_id=classroom_id, title=title)


def render_certificate_pdf(
    *, kind: str, recipient_name: str, title: str, certificate_number: str, issued_at: datetime
) -> bytes:
    settings = get_settings()
    buffer = io.BytesIO()
    page_size = landscape(A4)
    width, height = page_size
    c = canvas.Canvas(buffer, pagesize=page_size)

    margin = 1.2 * cm
    c.setStrokeColor(colors.HexColor("#1f3a93"))
    c.setLineWidth(3)
    c.rect(margin, margin, width - 2 * margin, height - 2 * margin)
    inner_margin = margin + 0.35 * cm
    c.setLineWidth(1)
    c.rect(inner_margin, inner_margin, width - 2 * inner_margin, height - 2 * inner_margin)

    c.setFillColor(colors.HexColor("#1f3a93"))
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(width / 2, height - 3.2 * cm, "WEBMAGIC INFORMATICA")

    label = _KIND_LABELS.get(kind, "Completion")
    c.setFont("Helvetica", 13)
    c.setFillColor(colors.HexColor("#555555"))
    c.drawCentredString(width / 2, height - 4.2 * cm, f"Certificate of {label} Completion")

    c.setFont("Helvetica", 11)
    c.drawCentredString(width / 2, height - 5.6 * cm, "This certifies that")

    c.setFont("Helvetica-Bold", 28)
    c.setFillColor(colors.HexColor("#111111"))
    c.drawCentredString(width / 2, height - 7.1 * cm, recipient_name)

    c.setFont("Helvetica", 11)
    c.setFillColor(colors.HexColor("#555555"))
    verb = "has successfully completed the course" if kind == "COURSE" else "has successfully completed the program"
    c.drawCentredString(width / 2, height - 8.3 * cm, verb)

    c.setFont("Helvetica-Bold", 18)
    c.setFillColor(colors.HexColor("#1f3a93"))
    c.drawCentredString(width / 2, height - 9.4 * cm, title)

    c.setFont("Helvetica", 10)
    c.setFillColor(colors.HexColor("#555555"))
    c.drawCentredString(width / 2, margin + 2.4 * cm, f"Issued on {issued_at.strftime('%d %B %Y')}")

    verify_url = f"{settings.frontend_base_url.rstrip('/')}/certificates/verify/{certificate_number}"
    c.setFont("Helvetica", 9)
    c.drawCentredString(width / 2, margin + 1.5 * cm, f"Certificate No. {certificate_number}  ·  Verify at {verify_url}")

    c.showPage()
    c.save()
    return buffer.getvalue()
