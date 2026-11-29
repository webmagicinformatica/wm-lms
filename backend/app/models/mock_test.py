"""Paid, timed mock exams for a certification (e.g. AWS SAA-C03).

A MockTestPack belongs to one Certification and holds several full-length
MockExams of MockQuestions. Buying a pack is an Order with
mock_test_pack_id set (same Razorpay flow as courses); a PAID order grants
every exam in the pack, with unlimited retakes. Each run is a MockAttempt:
answers and flags are saved as the learner goes, and the attempt is graded
on submit or automatically once its deadline passes.

Question bank files live in app/scripts/data/mock_tests/*.json and are
loaded by app.scripts.import_mock_tests (format: docs/mock-tests.md).
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, Numeric, String, Text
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
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=499)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    duration_minutes: Mapped[int] = mapped_column(Integer)
    pass_percent: Mapped[int] = mapped_column(Integer, default=72)
    # [{"name": str, "weight": int}] -- exam guide domains, for per-domain results.
    domains: Mapped[list[dict]] = mapped_column(JSON, default=list)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False)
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
