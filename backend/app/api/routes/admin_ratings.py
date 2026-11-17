"""Admin > Ratings: every lesson rating with its written review."""

import csv
import io
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.pagination import PageParams, count_rows
from app.database import get_db
from app.models.lesson_rating import LessonRating
from app.models.user import Role, User
from app.services.ratings import course_summaries, reviews_query, to_rows

router = APIRouter(prefix="/api/admin/ratings", tags=["admin-ratings"])


class AdminReviewRead(BaseModel):
    id: UUID
    rating: int
    feedback: str | None
    created_at: datetime
    updated_at: datetime
    lesson_id: UUID
    lesson_title: str
    course_id: UUID | None
    course_title: str | None
    course_slug: str | None
    user_id: UUID
    user_name: str
    user_email: str


class CourseRatingSummary(BaseModel):
    course_id: UUID
    course_title: str
    average: float
    count: int


class AdminReviewPage(BaseModel):
    items: list[AdminReviewRead]
    total: int
    page: int
    page_size: int
    courses: list[CourseRatingSummary]


@router.get("", response_model=AdminReviewPage)
async def list_ratings(
    course_id: UUID | None = Query(default=None),
    stars: int | None = Query(default=None, ge=1, le=5),
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminReviewPage:
    query = reviews_query(course_id=course_id, stars=stars)
    total = await count_rows(db, query)
    rows = to_rows((await db.execute(query.offset(page_params.offset).limit(page_params.page_size))).all())
    return AdminReviewPage(
        items=[AdminReviewRead(**vars(r)) for r in rows],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
        courses=[
            CourseRatingSummary(course_id=cid, course_title=title, average=avg, count=count)
            for cid, title, avg, count in await course_summaries(db)
        ],
    )


@router.get("/export.csv")
async def export_ratings_csv(
    course_id: UUID | None = Query(default=None),
    stars: int | None = Query(default=None, ge=1, le=5),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    rows = to_rows((await db.execute(reviews_query(course_id=course_id, stars=stars))).all())
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Date", "Course", "Lesson", "Stars", "Review", "Student", "Email"])
    for r in rows:
        writer.writerow(
            [
                r.updated_at.strftime("%Y-%m-%d %H:%M"),
                csv_cell(r.course_title or ""),
                csv_cell(r.lesson_title),
                r.rating,
                csv_cell(r.feedback or ""),
                csv_cell(r.user_name),
                csv_cell(r.user_email),
            ]
        )
    return Response(
        content=buffer.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="lesson-ratings.csv"'},
    )


@router.delete("/{rating_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_rating(
    rating_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Removes a rating (e.g. given by mistake); the course average updates."""
    rating = await db.get(LessonRating, rating_id)
    if rating is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rating not found")
    await db.delete(rating)
    await db.commit()
