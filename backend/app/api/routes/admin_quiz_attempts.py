from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.models.course import Course, Quiz
from app.models.quiz_attempt import QuizAttempt
from app.models.user import Role, User
from app.schemas.quiz import QuizAttemptAdminRead

router = APIRouter(prefix="/api/admin", tags=["admin-quiz-attempts"])


@router.get("/quiz-attempts", response_model=list[QuizAttemptAdminRead])
async def list_quiz_attempts(
    q: str | None = Query(
        default=None, description="Search by student name, email, quiz title, or course title"
    ),
    quiz_id: UUID | None = Query(default=None),
    course_id: UUID | None = Query(default=None, description="Filter to attempts taken through one course"),
    passed: bool | None = Query(default=None),
    is_practice: bool | None = Query(default=None),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[QuizAttemptAdminRead]:
    # Left join Course -- course_id is nullable (standalone/preview quizzes
    # taken with no course context), so an inner join would silently drop
    # those attempts from the report.
    query = (
        select(QuizAttempt)
        .join(User, User.id == QuizAttempt.user_id)
        .join(Quiz, Quiz.id == QuizAttempt.quiz_id)
        .outerjoin(Course, Course.id == QuizAttempt.course_id)
        .options(selectinload(QuizAttempt.quiz), selectinload(QuizAttempt.user), selectinload(QuizAttempt.course))
        .order_by(QuizAttempt.created_at.desc())
    )
    if q:
        query = query.where(
            User.name.ilike(f"%{q}%")
            | User.email.ilike(f"%{q}%")
            | Quiz.title.ilike(f"%{q}%")
            | Course.title.ilike(f"%{q}%")
        )
    if quiz_id:
        query = query.where(QuizAttempt.quiz_id == quiz_id)
    if course_id:
        query = query.where(QuizAttempt.course_id == course_id)
    if passed is not None:
        query = query.where(QuizAttempt.passed == passed)
    if is_practice is not None:
        query = query.where(QuizAttempt.is_practice == is_practice)

    attempts = list(await db.scalars(query))
    return [QuizAttemptAdminRead.from_attempt(a) for a in attempts]
