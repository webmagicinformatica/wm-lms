import csv
import io
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import case, distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.models.course import Course, Quiz
from app.models.quiz_attempt import QuizAttempt
from app.models.user import Role, User
from app.schemas.quiz import QuizAttemptAdminListResponse, QuizAttemptAdminRead, QuizAttemptAdminSummary

router = APIRouter(prefix="/api/admin", tags=["admin-quiz-attempts"])

EXPORT_ROW_LIMIT = 50_000

SORT_COLUMNS = {
    "date": QuizAttempt.created_at,
    "score": QuizAttempt.score,
    "student": User.name,
    "quiz": Quiz.title,
    "course": Course.title,
}

ATTEMPT_OPTIONS = (
    selectinload(QuizAttempt.quiz),
    selectinload(QuizAttempt.user),
    selectinload(QuizAttempt.course),
)


def _filtered(
    query,
    q: str | None,
    quiz_id: UUID | None,
    course_id: UUID | None,
    passed: bool | None,
    is_practice: bool | None,
    ids: list[UUID] | None = None,
):
    # Left join Course -- course_id is nullable (standalone/preview quizzes
    # taken with no course context), so an inner join would silently drop
    # those attempts from the report.
    query = (
        query.join(User, User.id == QuizAttempt.user_id)
        .join(Quiz, Quiz.id == QuizAttempt.quiz_id)
        .outerjoin(Course, Course.id == QuizAttempt.course_id)
    )
    if q:
        query = query.where(
            User.name.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | User.email.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | Quiz.title.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | Course.title.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
        )
    if quiz_id:
        query = query.where(QuizAttempt.quiz_id == quiz_id)
    if course_id:
        query = query.where(QuizAttempt.course_id == course_id)
    if passed is not None:
        query = query.where(QuizAttempt.passed == passed)
    if is_practice is not None:
        query = query.where(QuizAttempt.is_practice == is_practice)
    if ids:
        query = query.where(QuizAttempt.id.in_(ids))
    return query


@router.get("/quiz-attempts", response_model=QuizAttemptAdminListResponse)
async def list_quiz_attempts(
    q: str | None = Query(
        default=None, description="Search by student name, email, quiz title, or course title"
    ),
    quiz_id: UUID | None = Query(default=None),
    course_id: UUID | None = Query(default=None, description="Filter to attempts taken through one course"),
    passed: bool | None = Query(default=None),
    is_practice: bool | None = Query(default=None),
    sort: Literal["date", "score", "student", "quiz", "course"] = Query(default="date"),
    direction: Literal["asc", "desc"] = Query(default="desc", alias="dir"),
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> QuizAttemptAdminListResponse:
    filters = (q, quiz_id, course_id, passed, is_practice)

    column = SORT_COLUMNS[sort]
    ordering = column.asc().nulls_last() if direction == "asc" else column.desc().nulls_last()
    query = (
        _filtered(select(QuizAttempt), *filters)
        .options(*ATTEMPT_OPTIONS)
        .order_by(ordering, QuizAttempt.created_at.desc(), QuizAttempt.id)
    )
    attempts, total = await paginate_scalars(db, query, page_params)

    # Summary tiles reflect the whole filtered set, not just this page.
    stats = (
        await db.execute(
            _filtered(
                select(
                    func.count(QuizAttempt.id),
                    func.coalesce(func.sum(case((QuizAttempt.passed.is_(True), 1), else_=0)), 0),
                    func.coalesce(func.sum(case((QuizAttempt.is_practice.is_(False), 1), else_=0)), 0),
                    func.count(distinct(QuizAttempt.course_id)),
                    # Attempts with no course context form one extra group.
                    func.coalesce(func.max(case((QuizAttempt.course_id.is_(None), 1), else_=0)), 0),
                ).select_from(QuizAttempt),
                *filters,
            )
        )
    ).one()

    return QuizAttemptAdminListResponse(
        items=[QuizAttemptAdminRead.from_attempt(a) for a in attempts],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
        summary=QuizAttemptAdminSummary(
            total_attempts=stats[0],
            passed=stats[1],
            exam_attempts=stats[2],
            courses=stats[3] + stats[4],
        ),
    )


@router.get("/quiz-attempts/export.csv")
async def export_quiz_attempts_csv(
    q: str | None = Query(default=None),
    quiz_id: UUID | None = Query(default=None),
    course_id: UUID | None = Query(default=None),
    passed: bool | None = Query(default=None),
    is_practice: bool | None = Query(default=None),
    ids: list[UUID] | None = Query(default=None, description='Only these attempts ("Export selected")'),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Same filters as the admin quiz-attempts table, every matching row
    (or just the selected `ids`), newest first."""
    query = (
        _filtered(select(QuizAttempt), q, quiz_id, course_id, passed, is_practice, ids)
        .options(*ATTEMPT_OPTIONS)
        .order_by(QuizAttempt.created_at.desc())
        .limit(EXPORT_ROW_LIMIT)
    )
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["Student", "Email", "Quiz", "Course", "Mode", "Score", "Out of", "Percent", "Result", "Taken at (UTC)"]
    )
    for attempt in await db.scalars(query):
        writer.writerow(
            [
                csv_cell(attempt.user.name),
                csv_cell(attempt.user.email),
                csv_cell(attempt.quiz.title),
                csv_cell(attempt.course.title if attempt.course else ""),
                "Practice" if attempt.is_practice else "Exam",
                attempt.score,
                attempt.total,
                round(attempt.score / max(attempt.total, 1) * 100),
                "Passed" if attempt.passed else "Failed",
                attempt.created_at.strftime("%Y-%m-%d %H:%M"),
            ]
        )
    return Response(
        content="﻿" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="quiz-attempts.csv"'},
    )
