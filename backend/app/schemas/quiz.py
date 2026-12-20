from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel

from app.models.course import QuizQuestionType, SectionQuiz
from app.schemas.achievement import AchievementStudentRead
from app.schemas.certificate import CertificateRead
from app.schemas.milestone import MilestoneStudentRead
from app.schemas.quiz_resource import QuizResourceRead
from app.services.quiz import PASS_THRESHOLD, POINTS_PER_QUESTION, QUESTION_TIME_LIMIT_SECONDS

# --- Questions (instructor-facing, includes the answer key) ---


class QuizQuestionCreate(BaseModel):
    type: QuizQuestionType
    prompt: str
    data: dict[str, Any]
    order: int = 0
    explanation: str | None = None


class QuizQuestionUpdate(BaseModel):
    type: QuizQuestionType | None = None
    prompt: str | None = None
    data: dict[str, Any] | None = None
    order: int | None = None
    explanation: str | None = None


class QuizQuestionRead(BaseModel):
    id: UUID
    type: QuizQuestionType
    prompt: str
    data: dict[str, Any]
    order: int
    explanation: str | None

    model_config = {"from_attributes": True}


# --- Quiz (standalone, reusable content -- owned by instructor_id, not a
# course. Where it appears lives on SectionQuiz attachment rows.) ---


class QuizCreate(BaseModel):
    title: str
    description: str | None = None
    is_preview: bool = False
    duration_seconds: int | None = None
    order: int = 0  # only used by the section-scoped convenience create route


class QuizUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    is_preview: bool | None = None
    duration_seconds: int | None = None


class QuizRead(BaseModel):
    id: UUID
    instructor_id: UUID
    title: str
    description: str | None
    is_preview: bool
    duration_seconds: int | None

    model_config = {"from_attributes": True}


class QuizDetailRead(QuizRead):
    """Full quiz incl. every question and its correct answer -- instructor/
    admin only, served from the content-library routes."""

    questions: list[QuizQuestionRead] = []
    resources: list[QuizResourceRead] = []

    @classmethod
    def from_quiz(cls, quiz: "Quiz") -> "QuizDetailRead":  # noqa: F821 - forward ref, avoids import cycle
        return cls(
            id=quiz.id,
            instructor_id=quiz.instructor_id,
            title=quiz.title,
            description=quiz.description,
            is_preview=quiz.is_preview,
            duration_seconds=quiz.duration_seconds,
            questions=[QuizQuestionRead.model_validate(q) for q in quiz.questions],
            resources=[QuizResourceRead.model_validate(r) for r in sorted(quiz.resources, key=lambda r: r.order)],
        )


class QuizAttachCreate(BaseModel):
    quiz_id: UUID
    order: int = 0


class AttachedQuizRead(QuizRead):
    """A Quiz as it appears within one specific section, for the instructor
    course editor. Includes question_count but not the questions/answers
    themselves -- those load via the dedicated content-library edit page."""

    order: int
    question_count: int

    @classmethod
    def from_attachment(cls, link: SectionQuiz) -> "AttachedQuizRead":
        return cls(
            id=link.quiz.id,
            instructor_id=link.quiz.instructor_id,
            title=link.quiz.title,
            description=link.quiz.description,
            is_preview=link.quiz.is_preview,
            duration_seconds=link.quiz.duration_seconds,
            order=link.order,
            question_count=len(link.quiz.questions),
        )


# --- Public catalog (unauthenticated-safe) ---


class QuizSummaryPublicRead(BaseModel):
    """Listed inline on a course's public section list -- no questions here,
    just enough to show the quiz exists. Full (answer-stripped) questions are
    fetched via GET /api/quizzes/{id}/content once the student opens it."""

    id: UUID
    title: str
    description: str | None
    order: int
    question_count: int
    is_preview: bool
    duration_seconds: int | None
    # P10-25: the caller has passed this quiz in a real (not practice) attempt.
    completed: bool = False

    @classmethod
    def from_attachment(cls, link: SectionQuiz, completed: bool = False) -> "QuizSummaryPublicRead":
        return cls(
            completed=completed,
            id=link.quiz.id,
            title=link.quiz.title,
            description=link.quiz.description,
            order=link.order,
            question_count=len(link.quiz.questions),
            is_preview=link.quiz.is_preview,
            duration_seconds=link.quiz.duration_seconds,
        )


class QuizQuestionPublicRead(BaseModel):
    """Answer-stripped -- `data` has already had the correct answer removed
    (see app.services.quiz.strip_answer_key) by the time this is constructed.
    No `explanation` here either -- that's only revealed via the check/submit
    endpoints, once the student has actually answered."""

    id: UUID
    type: QuizQuestionType
    prompt: str
    data: dict[str, Any]
    order: int


class QuizPublicRead(BaseModel):
    id: UUID
    title: str
    description: str | None
    questions: list[QuizQuestionPublicRead] = []
    # Fixed, global quiz-taking rules -- surfaced here so the frontend's start
    # screen/timer never hardcodes numbers that could drift from the backend
    # (see app.services.quiz for the source of truth).
    time_limit_seconds: int = QUESTION_TIME_LIMIT_SECONDS
    points_per_question: int = POINTS_PER_QUESTION
    pass_threshold: float = PASS_THRESHOLD


class QuizSubmitAnswer(BaseModel):
    question_id: UUID
    answer: Any  # int (MCQ/FILL_BLANK option index) | bool (TRUE_FALSE) | dict[str, str] (MATCH left->right)


class QuizSubmitRequest(BaseModel):
    answers: list[QuizSubmitAnswer]
    # Practice runs are graded identically but don't represent the student's
    # official pass/fail record (see QuizAttempt.is_practice).
    is_practice: bool = False


class QuizQuestionCheckRequest(BaseModel):
    """Body for the practice-mode instant-check endpoint -- grades a single
    answer without waiting for the full quiz to be submitted."""

    answer: Any


class QuizQuestionResult(BaseModel):
    question_id: UUID
    correct: bool
    correct_answer: Any
    explanation: str | None = None


class QuizSubmitResult(BaseModel):
    score: int
    total: int
    passed: bool
    pass_threshold: float = PASS_THRESHOLD
    results: list[QuizQuestionResult]
    achievements_awarded: list[AchievementStudentRead] = []
    # P10-25: a passed quiz counts toward the course, so passing the last item can issue the certificate.
    certificates_issued: list[CertificateRead] = []
    milestones_awarded: list[MilestoneStudentRead] = []


# --- Student-facing: a student's own attempt history for one quiz ---


class QuizAttemptRead(BaseModel):
    id: UUID
    is_practice: bool
    score: int
    total: int
    passed: bool
    created_at: datetime

    @classmethod
    def from_attempt(cls, attempt: "QuizAttempt") -> "QuizAttemptRead":  # noqa: F821
        return cls(
            id=attempt.id,
            is_practice=attempt.is_practice,
            score=attempt.score,
            total=attempt.total,
            passed=attempt.passed,
            created_at=attempt.created_at,
        )


# --- Admin reporting ---


class QuizAttemptAdminRead(BaseModel):
    id: UUID
    quiz_id: UUID
    quiz_title: str
    user_id: UUID
    user_name: str
    user_email: str
    course_id: UUID | None
    course_title: str | None
    is_practice: bool
    score: int
    total: int
    passed: bool
    created_at: datetime

    @classmethod
    def from_attempt(cls, attempt: "QuizAttempt") -> "QuizAttemptAdminRead":  # noqa: F821
        return cls(
            id=attempt.id,
            quiz_id=attempt.quiz_id,
            quiz_title=attempt.quiz.title,
            user_id=attempt.user_id,
            user_name=attempt.user.name,
            user_email=attempt.user.email,
            course_id=attempt.course_id,
            course_title=attempt.course.title if attempt.course else None,
            is_practice=attempt.is_practice,
            score=attempt.score,
            total=attempt.total,
            passed=attempt.passed,
            created_at=attempt.created_at,
        )


class QuizAttemptAdminSummary(BaseModel):
    """Totals over the whole filtered set (not just the current page)."""

    total_attempts: int
    passed: int
    exam_attempts: int
    courses: int


class QuizAttemptAdminListResponse(BaseModel):
    items: list[QuizAttemptAdminRead]
    total: int
    page: int
    page_size: int
    summary: QuizAttemptAdminSummary
