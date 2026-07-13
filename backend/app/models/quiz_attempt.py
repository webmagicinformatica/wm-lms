import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.course import Course, Quiz
    from app.models.user import User


class QuizAttempt(Base):
    """One completed run of a Quiz by a student -- created when they hit
    Submit on the last question (see catalog.py submit_quiz), not per
    in-progress answer. `answers` snapshots each question's submitted answer
    and correctness for the admin-facing attempt history; `is_practice`
    distinguishes a practice-mode run (untimed-forgiving, instant reveal
    available) from an official exam-mode attempt -- practice runs are kept
    for visibility but don't represent the student's graded record."""

    __tablename__ = "quiz_attempts"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    quiz_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("quizzes.id"))
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    # Which course's section this attempt was taken through, if any -- quizzes
    # are standalone/reusable content so this can be null (e.g. taken via a
    # free-preview link with no course context).
    course_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("courses.id"), nullable=True)
    is_practice: Mapped[bool] = mapped_column(Boolean, default=False)
    score: Mapped[int] = mapped_column(Integer)
    total: Mapped[int] = mapped_column(Integer)
    passed: Mapped[bool] = mapped_column(Boolean)
    answers: Mapped[list] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    quiz: Mapped["Quiz"] = relationship()
    user: Mapped["User"] = relationship()
    course: Mapped["Course | None"] = relationship()
