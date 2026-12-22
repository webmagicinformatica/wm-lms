"""Timed mock exams for a certification (e.g. AWS SAA-C03).

A MockTestPack belongs to one Certification and holds several full-length
MockExams of MockQuestions. Since Phase 2e the full exams are part of
Premium; packs are no longer sold one by one while Premium is on.
A PAID Order with mock_test_pack_id set (bought before, or while Premium is
switched off) still grants every exam in the pack for good. Each run is a
MockAttempt: answers and flags are saved as the learner goes, and the
attempt is graded on submit or automatically once its deadline passes.

Free for every signed-in learner: a MockReadinessAttempt, a 15-question,
20-minute check drawn from the pack (app/services/mock_readiness.py).
Premium extras: MockTutorMessage (the AI tutor on the review screen) and
MockStudyMatch (lessons matched to each exam domain, cached per pack).

Question bank files live in app/scripts/data/mock_tests/*.json and are
loaded by app.scripts.import_mock_tests (format: docs/mock-tests.md).
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, Numeric, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.certification import Certification
    from app.models.user import User


def _now() -> datetime:
    return datetime.now(timezone.utc)


class MockTestPack(Base):
    __tablename__ = "mock_test_packs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    certification_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("certifications.id", ondelete="CASCADE"), unique=True
    )
    exam_code: Mapped[str] = mapped_column(String(50))
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=199)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    duration_minutes: Mapped[int] = mapped_column(Integer)
    pass_percent: Mapped[int] = mapped_column(Integer, default=72)
    # [{"name": str, "weight": int}] -- exam guide domains, for per-domain results.
    domains: Mapped[list[dict]] = mapped_column(JSON, default=list)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False)
    # MT-01: sold on its own (at `price`) also while Premium is on; Premium still includes it.
    sold_separately: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    certification: Mapped["Certification"] = relationship()
    exams: Mapped[list["MockExam"]] = relationship(
        back_populates="pack", cascade="all, delete-orphan", order_by="MockExam.order"
    )


class MockExam(Base):
    __tablename__ = "mock_exams"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("mock_test_packs.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(255))
    order: Mapped[int] = mapped_column(Integer, default=0)

    pack: Mapped[MockTestPack] = relationship(back_populates="exams")
    questions: Mapped[list["MockQuestion"]] = relationship(
        back_populates="exam", cascade="all, delete-orphan", order_by="MockQuestion.order"
    )


class MockQuestion(Base):
    """`type` is "single" (one correct option) or "multiple" ("choose N",
    all-or-nothing). `correct` is a list of 0-based option indexes;
    `references` is [{"title", "url"}]. Prompt/explanation are Markdown."""

    __tablename__ = "mock_questions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    exam_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("mock_exams.id", ondelete="CASCADE"), index=True)
    order: Mapped[int] = mapped_column(Integer, default=0)
    type: Mapped[str] = mapped_column(String(16), default="single")
    choose: Mapped[int] = mapped_column(Integer, default=1)
    domain: Mapped[str | None] = mapped_column(String(255), nullable=True)
    prompt: Mapped[str] = mapped_column(Text)
    options: Mapped[list[str]] = mapped_column(JSON)
    correct: Mapped[list[int]] = mapped_column(JSON)
    explanation: Mapped[str | None] = mapped_column(Text, nullable=True)
    references: Mapped[list[dict]] = mapped_column(JSON, default=list)

    exam: Mapped[MockExam] = relationship(back_populates="questions")


class MockAttempt(Base):
    __tablename__ = "mock_attempts"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    exam_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("mock_exams.id", ondelete="CASCADE"), index=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    deadline_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # {question_id: [option indexes]} and [question_id, ...]
    answers: Mapped[dict] = mapped_column(JSON, default=dict)
    flagged: Mapped[list[str]] = mapped_column(JSON, default=list)
    # Filled on grading.
    score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    percent: Mapped[int | None] = mapped_column(Integer, nullable=True)
    passed: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    # [{"domain", "correct", "total"}]
    domain_results: Mapped[list[dict] | None] = mapped_column(JSON, nullable=True)

    exam: Mapped[MockExam] = relationship()
    user: Mapped["User"] = relationship()


class MockReadinessAttempt(Base):
    """The free readiness check: a fixed set of questions from the pack
    (question_ids, chosen by services/mock_readiness.readiness_question_ids),
    20 minutes, one start every 7 days per pack (counted from started_at).
    At most one ungraded attempt per learner and pack (partial unique index).
    emailed_at marks the results email (sent once, at most one a day per
    pack)."""

    __tablename__ = "mock_readiness_attempts"
    __table_args__ = (
        Index("ix_mock_readiness_user_pack", "user_id", "pack_id", "started_at"),
        Index(
            "uq_mock_readiness_open",
            "user_id",
            "pack_id",
            unique=True,
            postgresql_where=text("submitted_at IS NULL"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    pack_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("mock_test_packs.id", ondelete="CASCADE"), index=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    deadline_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    question_ids: Mapped[list[str]] = mapped_column(JSON, default=list)
    answers: Mapped[dict] = mapped_column(JSON, default=dict)
    score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    percent: Mapped[int | None] = mapped_column(Integer, nullable=True)
    domain_results: Mapped[list[dict] | None] = mapped_column(JSON, nullable=True)
    emailed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    pack: Mapped[MockTestPack] = relationship()
    user: Mapped["User"] = relationship()


class MockTutorMessage(Base):
    """One AI tutor explanation of one question of a graded full-exam
    attempt (Premium). Asking about the same question again returns the
    saved answer; rows from today count toward the daily limit. An empty
    `answer` is a placeholder: the AI is answering it right now (the slot
    is taken before the AI call so the daily limit can't be raced)."""

    __tablename__ = "mock_tutor_messages"
    __table_args__ = (
        UniqueConstraint("attempt_id", "question_id", name="uq_mock_tutor_attempt_question"),
        Index("ix_mock_tutor_user_created", "user_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    attempt_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("mock_attempts.id", ondelete="CASCADE"))
    question_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("mock_questions.id", ondelete="CASCADE"))
    answer: Mapped[str] = mapped_column(Text)
    provider_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    input_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    output_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class MockStudyMatch(Base):
    """Lessons from our published courses that teach one exam domain, as
    matched once per pack and domain (the study plan). `lessons` is
    [{"lesson_id", "lesson_title", "course_slug", "course_title"}].
    matched_by is "ai", or "keywords" when no AI model was set up or the AI
    call failed; a keyword match is retried with the AI after 24 hours.
    Cleared when the pack is re-imported."""

    __tablename__ = "mock_study_matches"
    __table_args__ = (UniqueConstraint("pack_id", "domain", name="uq_mock_study_match"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("mock_test_packs.id", ondelete="CASCADE"))
    domain: Mapped[str] = mapped_column(String(255))
    lessons: Mapped[list[dict]] = mapped_column(JSON, default=list)
    matched_by: Mapped[str] = mapped_column(String(16), default="ai")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
