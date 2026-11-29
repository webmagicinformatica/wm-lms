"""AI course assistant (app/services/course_assistant.py).

GET  /api/courses/{course_id}/assistant   whether it's available (or locked behind Premium) + questions left today
POST /api/courses/{course_id}/assistant   ask a question
GET  /api/admin/assistant-messages        recent questions and answers (admin)
"""

from datetime import datetime, time, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import require_role
from app.database import get_db
from app.models.assistant_message import AssistantMessage
from app.models.course import Course
from app.models.user import Role, User
from app.core.access import has_course_access
from app.services.ai_providers import active_provider
from app.services.course_assistant import AssistantUnavailable, answer_question, parse_item_id
from app.services.premium import has_premium
from app.services.site_features import get_site_features

router = APIRouter(prefix="/api", tags=["course-assistant"])


class AssistantStatus(BaseModel):
    available: bool
    remaining_today: int
    daily_limit: int
    # True when the assistant is on but this learner needs Premium for it, so
    # the lesson page can show the locked "Ask AI" tab instead of nothing.
    locked: bool = False


class AskRequest(BaseModel):
    question: str = Field(min_length=3, max_length=1000)
    current_item_id: str | None = None


class AskResponse(BaseModel):
    answer: str
    sources: list[dict]
    remaining_today: int


class AdminMessage(BaseModel):
    id: UUID
    user_name: str
    course_title: str
    question: str
    answer: str | None
    created_at: datetime


async def _used_today(db: AsyncSession, user: User) -> int:
    start = datetime.combine(datetime.now(timezone.utc).date(), time.min, tzinfo=timezone.utc)
    return (
        await db.scalar(
            select(func.count(AssistantMessage.id)).where(
                AssistantMessage.user_id == user.id, AssistantMessage.created_at >= start
            )
        )
        or 0
    )


class _PremiumRequired(HTTPException):
    """402 from `_check`: the assistant is on, but this learner lacks Premium."""

    def __init__(self) -> None:
        super().__init__(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="The AI assistant is part of Premium.")


async def _check(db: AsyncSession, course_id: UUID, user: User) -> Course:
    features = await get_site_features(db)
    if not features.ai_assistant_enabled or await active_provider(db) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The course assistant is not available.")
    # Once Premium Career is launched, the assistant is a Premium feature.
    if features.premium_enabled and not await has_premium(db, user):
        raise _PremiumRequired()
    course = await db.get(Course, course_id)
    if course is None or not await has_course_access(db, user, course):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Enroll in this course to use its assistant.")
    return course


@router.get("/courses/{course_id}/assistant", response_model=AssistantStatus)
async def assistant_status(
    course_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AssistantStatus:
    limit = get_settings().ai_assistant_daily_limit
    try:
        await _check(db, course_id, user)
    except _PremiumRequired:
        # On for the site, but Premium-only: the page shows a locked tab
        # (still only to learners who have access to the course).
        course = await db.get(Course, course_id)
        locked = course is not None and await has_course_access(db, user, course)
        return AssistantStatus(available=False, locked=locked, remaining_today=0, daily_limit=limit)
    except HTTPException:
        return AssistantStatus(available=False, remaining_today=0, daily_limit=limit)
    return AssistantStatus(available=True, remaining_today=max(0, limit - await _used_today(db, user)), daily_limit=limit)


@router.post("/courses/{course_id}/assistant", response_model=AskResponse)
async def ask_assistant(
    course_id: UUID,
    payload: AskRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AskResponse:
    course = await _check(db, course_id, user)
    limit = get_settings().ai_assistant_daily_limit
    used = await _used_today(db, user)
    if used >= limit and user.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"You've used today's {limit} questions. The assistant resets at midnight (UTC).",
        )
    try:
        result = await answer_question(db, course, payload.question.strip(), parse_item_id(payload.current_item_id))
    except AssistantUnavailable as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    db.add(
        AssistantMessage(
            user_id=user.id,
            course_id=course.id,
            question=payload.question.strip(),
            answer=result.answer,
            sources=result.sources,
            provider_name=result.provider_name,
            input_tokens=result.input_tokens,
            output_tokens=result.output_tokens,
        )
    )
    await db.commit()
    return AskResponse(answer=result.answer, sources=result.sources, remaining_today=max(0, limit - used - 1))


@router.get("/admin/assistant-messages", response_model=list[AdminMessage])
async def admin_assistant_messages(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[AdminMessage]:
    rows = (
        await db.execute(
            select(AssistantMessage, User.name, Course.title)
            .join(User, User.id == AssistantMessage.user_id)
            .outerjoin(Course, Course.id == AssistantMessage.course_id)
            .order_by(AssistantMessage.created_at.desc())
            .limit(200)
        )
    ).all()
    return [
        AdminMessage(
            id=m.id, user_name=name, course_title=title or "Job coach", question=m.question, answer=m.answer,
            created_at=m.created_at,
        )
        for m, name, title in rows
    ]
