""""Notify me" sign-ups for coming-soon courses (CourseStatus.COMING_SOON)."""

import csv
import io
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.csv_export import csv_cell
from app.core.deps import get_current_user_optional, require_role
from app.core.rate_limit import rate_limit
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.models.course import Course, CourseStatus
from app.models.course_waitlist import CourseWaitlistEntry
from app.models.user import Role, User
from app.schemas.course_waitlist import (
    CourseWaitlistCourseCount,
    CourseWaitlistEntryRead,
    CourseWaitlistJoin,
    CourseWaitlistJoinResult,
    CourseWaitlistPage,
)
from app.config import get_settings
from app.models.newsletter import NewsletterSubscriber
from app.services.google_contacts import sync_google_contact
from app.services.mailer import trigger_email

router = APIRouter(prefix="/api", tags=["course-waitlist"])


@router.post(
    "/catalog/courses/{slug}/waitlist",
    response_model=CourseWaitlistJoinResult,
    dependencies=[Depends(rate_limit("course_waitlist", 20, 3600))],
)
async def join_course_waitlist(
    slug: str,
    payload: CourseWaitlistJoin,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> CourseWaitlistJoinResult:
    """Public. Logged-in visitors are signed up with their account's name,
    email and phone; others must supply a name and email. Idempotent."""
    course = await db.scalar(select(Course).where(Course.slug == slug))
    if course is None or course.status != CourseStatus.COMING_SOON:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    name = (payload.name or (user.name if user else "") or "").strip()
    email = str(payload.email or (user.email if user else "") or "").strip().lower()
    phone = (payload.phone or (user.phone_number if user else None) or "").strip() or None
    if not name or not email:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Please enter your name and email."
        )

    # "Notify me" also signs them up for email updates (the newsletter list).
    if await db.scalar(select(NewsletterSubscriber.id).where(NewsletterSubscriber.email == email)) is None:
        db.add(NewsletterSubscriber(email=email))

    existing = await db.scalar(
        select(CourseWaitlistEntry).where(
            CourseWaitlistEntry.course_id == course.id, CourseWaitlistEntry.email == email
        )
    )
    if existing is not None:
        await db.commit()
        return CourseWaitlistJoinResult(joined=True, already_on_list=True)

    db.add(
        CourseWaitlistEntry(
            course_id=course.id, user_id=user.id if user else None, name=name, email=email, phone=phone
        )
    )
    await db.commit()
    sync_google_contact("course_waitlist", name, email, phone)
    site = get_settings().frontend_base_url.rstrip("/")
    trigger_email(
        "course_waitlist_joined",
        email,
        {"user_name": name.split()[0] if name else "there", "course_title": course.title, "course_url": f"{site}/courses/{course.slug}"},
    )
    return CourseWaitlistJoinResult(joined=True, already_on_list=False)


def _entries_query(course_id: UUID | None):
    query = (
        select(CourseWaitlistEntry)
        .options(selectinload(CourseWaitlistEntry.course))
        .order_by(CourseWaitlistEntry.created_at.desc(), CourseWaitlistEntry.id)
    )
    if course_id is not None:
        query = query.where(CourseWaitlistEntry.course_id == course_id)
    return query


async def _entries(db: AsyncSession, course_id: UUID | None) -> list[CourseWaitlistEntry]:
    return list(await db.scalars(_entries_query(course_id)))


@router.get("/admin/course-waitlist", response_model=CourseWaitlistPage)
async def list_course_waitlist(
    course_id: UUID | None = Query(default=None),
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> CourseWaitlistPage:
    entries, total = await paginate_scalars(db, _entries_query(course_id), page_params)
    count_query = (
        select(Course.id, Course.title, func.count(CourseWaitlistEntry.id))
        .join(CourseWaitlistEntry, CourseWaitlistEntry.course_id == Course.id)
        .group_by(Course.id, Course.title)
        .order_by(func.count(CourseWaitlistEntry.id).desc(), Course.title)
    )
    if course_id is not None:
        count_query = count_query.where(Course.id == course_id)
    by_course = [
        CourseWaitlistCourseCount(course_id=row[0], course_title=row[1], count=row[2])
        for row in (await db.execute(count_query)).all()
    ]
    return CourseWaitlistPage(
        by_course=by_course,
        items=[
            CourseWaitlistEntryRead(
                id=e.id,
                course_id=e.course_id,
                course_title=e.course.title,
                name=e.name,
                email=e.email,
                phone=e.phone,
                created_at=e.created_at,
            )
            for e in entries
        ],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.get("/admin/course-waitlist/export.csv")
async def export_course_waitlist_csv(
    course_id: UUID | None = Query(default=None),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Course", "Name", "Email", "Phone", "Signed up (UTC)"])
    for e in await _entries(db, course_id):
        writer.writerow(
            [
                csv_cell(e.course.title),
                csv_cell(e.name),
                csv_cell(e.email),
                csv_cell(e.phone),
                e.created_at.strftime("%Y-%m-%d %H:%M"),
            ]
        )
    return Response(
        content="﻿" + buffer.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="course-waitlist.csv"'},
    )
