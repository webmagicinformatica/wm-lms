import csv
import io
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.routes.catalog import _course_rating_map
from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.database import get_db
from app.models.course import Course, Section, SectionLesson, SectionQuiz
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.lab import CourseLabAttachment
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_progress import LessonProgress
from app.models.user import Role, User
from app.schemas.enrollment import (
    AdminEnrollmentListResponse,
    AdminEnrollmentRead,
    EnrollmentCountByCourse,
    EnrollmentCreate,
    EnrollmentRead,
    EnrollmentUpdate,
    StudentEnrollmentRead,
)
from app.schemas.lesson_bookmark import BookmarkCount, BookmarkedLessonRead
from app.services.enrollment import enroll_user

router = APIRouter(prefix="/api", tags=["enrollments"])


@router.get("/student/bookmarks/count", response_model=BookmarkCount)
async def count_my_bookmarks(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> BookmarkCount:
    """Just the number, for the student sidebar badge -- the full list joins
    every bookmarked lesson's course for link-back context."""
    # Same rows the list shows: skip lessons detached from every section.
    linked = select(SectionLesson.id).where(SectionLesson.lesson_id == LessonBookmark.lesson_id).exists()
    count = await db.scalar(
        select(func.count(LessonBookmark.id)).where(LessonBookmark.user_id == user.id, linked)
    )
    return BookmarkCount(count=count or 0)


@router.get("/student/bookmarks", response_model=list[BookmarkedLessonRead])
async def list_my_bookmarks(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[BookmarkedLessonRead]:
    bookmarks = list(
        await db.scalars(
            select(LessonBookmark)
            .where(LessonBookmark.user_id == user.id)
            .options(selectinload(LessonBookmark.lesson))
            .order_by(LessonBookmark.created_at.desc())
        )
    )
    if not bookmarks:
        return []

    lesson_ids = [b.lesson_id for b in bookmarks]
    links = list(
        await db.scalars(
            select(SectionLesson)
            .where(SectionLesson.lesson_id.in_(lesson_ids))
            .options(selectinload(SectionLesson.section).selectinload(Section.course))
        )
    )
    # A lesson can be attached to more than one section/course -- pick the
    # first one found for link-back context (same reusable-content model as
    # everywhere else Lesson is used).
    link_by_lesson: dict[UUID, SectionLesson] = {}
    for link in links:
        link_by_lesson.setdefault(link.lesson_id, link)

    results: list[BookmarkedLessonRead] = []
    for bookmark in bookmarks:
        link = link_by_lesson.get(bookmark.lesson_id)
        if link is None:
            continue  # lesson has been detached from every section -- nothing to link back to
        results.append(
            BookmarkedLessonRead(
                lesson_id=bookmark.lesson_id,
                lesson_title=bookmark.lesson.title,
                course_slug=link.section.course.slug,
                course_title=link.section.course.title,
                section_title=link.section.title,
                duration_seconds=bookmark.lesson.duration_seconds,
                bookmarked_at=bookmark.created_at,
            )
        )
    return results


@router.get("/student/enrollments", response_model=list[StudentEnrollmentRead])
async def list_my_enrollments(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[StudentEnrollmentRead]:
    query = (
        select(Enrollment)
        .where(Enrollment.user_id == user.id)
        .options(
            selectinload(Enrollment.course).selectinload(Course.instructor),
            selectinload(Enrollment.course).selectinload(Course.category),
            selectinload(Enrollment.course).selectinload(Course.tags),
            selectinload(Enrollment.course).selectinload(Course.tools),
            selectinload(Enrollment.course)
            .selectinload(Course.sections)
            .selectinload(Section.lesson_links)
            .selectinload(SectionLesson.lesson),
            selectinload(Enrollment.course)
            .selectinload(Course.sections)
            .selectinload(Section.quiz_links)
            .selectinload(SectionQuiz.quiz),
            selectinload(Enrollment.course).selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
        )
    )
    enrollments = list(await db.scalars(query))
    course_ids = [e.course_id for e in enrollments]

    rating_map = await _course_rating_map(db, course_ids)

    # Distinct lesson ids: a lesson linked into two sections of one course
    # joins twice and would otherwise be counted twice.
    completed_counts: dict[UUID, int] = {}
    last_studied: dict[UUID, datetime | None] = {}
    if course_ids:
        rows = (
            await db.execute(
                select(
                    Section.course_id,
                    func.count(func.distinct(LessonProgress.lesson_id)),
                    func.max(LessonProgress.completed_at),
                )
                .select_from(LessonProgress)
                .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
                .join(Section, Section.id == SectionLesson.section_id)
                .where(LessonProgress.user_id == user.id, Section.course_id.in_(course_ids))
                .group_by(Section.course_id)
            )
        ).all()
        completed_counts = {course_id: count for course_id, count, _ in rows}
        last_studied = {course_id: latest for course_id, _, latest in rows}

    return [
        StudentEnrollmentRead.from_enrollment(
            e,
            *rating_map.get(e.course_id, (None, 0)),
            completed_counts.get(e.course_id, 0),
            last_studied.get(e.course_id),
        )
        for e in enrollments
    ]


def _filter_enrollments(query, course_id: UUID | None, source, status_filter, q: str | None):
    if course_id is not None:
        query = query.where(Enrollment.course_id == course_id)
    if source is not None:
        query = query.where(Enrollment.source == source)
    if status_filter is not None:
        query = query.where(Enrollment.status == status_filter)
    if q:
        pattern = contains_pattern(q)
        query = query.where(
            User.name.ilike(pattern, escape=LIKE_ESCAPE) | User.email.ilike(pattern, escape=LIKE_ESCAPE)
        )
    return query


@router.get("/admin/enrollments", response_model=AdminEnrollmentListResponse)
async def list_all_enrollments(
    q: str | None = Query(default=None, description="Search by student name or email"),
    course_id: UUID | None = Query(default=None),
    source: EnrollmentSource | None = Query(default=None),
    status_filter: EnrollmentStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminEnrollmentListResponse:
    count_query = _filter_enrollments(
        select(func.count(Enrollment.id)).join(User, User.id == Enrollment.user_id),
        course_id,
        source,
        status_filter,
        q,
    )
    total = await db.scalar(count_query) or 0

    page_query = _filter_enrollments(
        select(Enrollment)
        .join(User, User.id == Enrollment.user_id)
        .options(selectinload(Enrollment.course)),
        course_id,
        source,
        status_filter,
        q,
    )
    page_query = page_query.order_by(Enrollment.enrolled_at.desc()).offset((page - 1) * page_size).limit(page_size)

    enrollments = list(await db.scalars(page_query))
    if not enrollments:
        return AdminEnrollmentListResponse(items=[], total=total, page=page, page_size=page_size)

    users = await db.scalars(select(User).where(User.id.in_({e.user_id for e in enrollments})))
    user_by_id = {u.id: u for u in users}

    items = [
        AdminEnrollmentRead(
            id=e.id,
            user_id=e.user_id,
            user_name=user_by_id[e.user_id].name,
            user_email=user_by_id[e.user_id].email,
            user_phone=user_by_id[e.user_id].phone_number,
            course_id=e.course_id,
            course_title=e.course.title,
            source=e.source,
            status=e.status,
            order_id=e.order_id,
            classroom_batch_id=e.classroom_batch_id,
            enrolled_at=e.enrolled_at,
        )
        for e in enrollments
    ]
    return AdminEnrollmentListResponse(items=items, total=total, page=page, page_size=page_size)


EXPORT_ROW_LIMIT = 50_000


@router.get("/admin/enrollments/export.csv")
async def export_enrollments_csv(
    q: str | None = Query(default=None),
    course_id: UUID | None = Query(default=None),
    source: EnrollmentSource | None = Query(default=None),
    status_filter: EnrollmentStatus | None = Query(default=None, alias="status"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Same filters as the admin enrollments table, every matching row, as a
    CSV of the student's contact details for each enrollment."""
    query = _filter_enrollments(
        select(Enrollment, User)
        .join(User, User.id == Enrollment.user_id)
        .options(selectinload(Enrollment.course)),
        course_id,
        source,
        status_filter,
        q,
    ).order_by(Enrollment.enrolled_at.desc()).limit(EXPORT_ROW_LIMIT)

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Name", "Email", "Phone", "Course", "Source", "Status", "Enrolled at (UTC)"])
    for enrollment, user in (await db.execute(query)).all():
        writer.writerow(
            [
                csv_cell(user.name),
                csv_cell(user.email),
                csv_cell(user.phone_number),
                csv_cell(enrollment.course.title),
                enrollment.source.value,
                enrollment.status.value,
                enrollment.enrolled_at.strftime("%Y-%m-%d %H:%M"),
            ]
        )
    return Response(
        content="\ufeff" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="enrollments.csv"'},
    )


@router.get("/admin/enrollments/counts-by-course", response_model=list[EnrollmentCountByCourse])
async def count_active_enrollments_by_course(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[EnrollmentCountByCourse]:
    """Cheap per-course active-enrollment aggregate for pages (e.g. the admin
    courses list) that only need a count, not every enrollment row."""
    rows = await db.execute(
        select(Enrollment.course_id, func.count(Enrollment.id))
        .where(Enrollment.status == EnrollmentStatus.ACTIVE)
        .group_by(Enrollment.course_id)
    )
    return [EnrollmentCountByCourse(course_id=course_id, count=count) for course_id, count in rows.all()]


@router.post(
    "/admin/enrollments", response_model=EnrollmentRead, status_code=status.HTTP_201_CREATED
)
async def create_enrollment(
    payload: EnrollmentCreate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Enrollment:
    if payload.source == EnrollmentSource.PREMIUM:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="PREMIUM is set automatically for Premium members; choose Manual, Free or Paid.",
        )
    if payload.user_id is not None:
        target_user_id = payload.user_id
    else:
        target_user = await db.scalar(select(User).where(User.email == payload.email))
        if target_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        target_user_id = target_user.id

    return await enroll_user(db, target_user_id, payload.course_id, payload.source)


@router.patch("/admin/enrollments/{enrollment_id}", response_model=EnrollmentRead)
async def update_enrollment(
    enrollment_id: UUID,
    payload: EnrollmentUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Enrollment:
    enrollment = await db.get(Enrollment, enrollment_id)
    if enrollment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found")

    if payload.email is not None:
        target_user = await db.scalar(select(User).where(User.email == payload.email))
        if target_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        enrollment.user_id = target_user.id
    elif payload.user_id is not None:
        enrollment.user_id = payload.user_id

    if payload.course_id is not None:
        enrollment.course_id = payload.course_id
    if payload.source == EnrollmentSource.PREMIUM and enrollment.source != EnrollmentSource.PREMIUM:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="PREMIUM is set automatically for Premium members; choose Manual, Free or Paid.",
        )
    if payload.source is not None:
        enrollment.source = payload.source
    if payload.status is not None:
        enrollment.status = payload.status

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That student is already enrolled in this course.",
        )
    await db.refresh(enrollment)
    return enrollment


@router.delete("/admin/enrollments/{enrollment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_enrollment(
    enrollment_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    enrollment = await db.get(Enrollment, enrollment_id)
    if enrollment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found")
    await db.delete(enrollment)
    await db.commit()
