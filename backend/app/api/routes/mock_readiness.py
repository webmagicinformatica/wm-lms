"""Mock tests sell Premium (Phase 2e; logic in app/services/mock_readiness.py).

Free readiness check (signed-in learners, every pack):
  POST /api/mock-tests/{pack_id}/readiness     start (or resume); 409 within 7 days of the last start
                                               (abandoned, expired checks are graded first)
  GET  /api/mock-readiness/{id}                questions + saved answers, or the result (3 questions
                                               reviewed, the rest locked)
  PUT  /api/mock-readiness/{id}/answer         save one answer
  POST /api/mock-readiness/{id}/submit         grade (+ the mock_readiness_result email)
Premium extras on a graded full exam:
  POST /api/mock-attempts/{id}/tutor           AI tutor on one question (30 a day; the slot is taken
                                               before the AI call, 409 while one is being answered)
  GET  /api/mock-attempts/{id}/study-plan      weakest domains first, matching lessons, next exam
Placement:
  GET  /api/mock-tests/for-course/{course_id}  the "Practice for <exam>" card (null when none)
  GET  /api/student/mock-readiness             the dashboard "Get certified" card
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import delete, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user_optional, require_role
from app.database import get_db
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.enrollment import Enrollment
from app.models.mock_test import (
    MockAttempt,
    MockExam,
    MockQuestion,
    MockReadinessAttempt,
    MockTestPack,
    MockTutorMessage,
)
from app.models.user import Role, User
from app.services.ai_providers import AIProviderError, active_provider, complete
from app.services.mock_readiness import (
    READINESS_MINUTES,
    READINESS_REVIEWED,
    TUTOR_DAILY_LIMIT,
    domain_lessons,
    grade_readiness,
    india_date,
    is_correct,
    next_check_at,
    readiness_label,
    readiness_question_ids,
    send_readiness_email,
    tutor_day_start,
    tutor_prompt,
    weakest_domain,
)
from app.services.premium import has_premium
from app.services.premium_notifications import lock_member
from app.services.site_features import get_site_features

router = APIRouter(prefix="/api", tags=["mock-readiness"])

GRACE = timedelta(seconds=30)
# A tutor placeholder older than this is a request that died mid-call: it
# is cleared and the question can be asked again.
TUTOR_PENDING_STALE = timedelta(minutes=3)


def _now() -> datetime:
    return datetime.now(timezone.utc)


# ---------- schemas ----------


class ReadinessQuestion(BaseModel):
    id: UUID
    type: str
    choose: int
    domain: str | None
    prompt: str
    options: list[str]


class ReadinessReviewed(ReadinessQuestion):
    number: int
    correct: list[int]
    selected: list[int]
    is_correct: bool
    explanation: str | None
    references: list[dict]


class ReadinessLocked(BaseModel):
    id: UUID
    number: int
    domain: str | None
    prompt: str
    outcome: str  # correct | incorrect | unanswered


class ReadinessAttemptRead(BaseModel):
    id: UUID
    pack_id: UUID
    exam_code: str
    certification_slug: str
    certification_title: str
    pass_percent: int
    started_at: datetime
    deadline_at: datetime
    server_now: datetime
    submitted_at: datetime | None
    answers: dict[str, list[int]]
    questions: list[ReadinessQuestion] | None = None
    # Graded only:
    score: int | None = None
    total: int | None = None
    percent: int | None = None
    label: str | None = None
    weakest_domain: str | None = None
    domain_results: list[dict] | None = None
    reviewed: list[ReadinessReviewed] | None = None
    locked: list[ReadinessLocked] | None = None
    next_available_at: datetime | None = None
    # What the locked questions lead to: "premium" members / "purchased" /
    # "admin" get "Start full exam"; None gets the Premium prompt.
    access: str | None = None
    premium_enabled: bool = False
    full_exam_count: int = 0
    first_exam_id: UUID | None = None
    # MT-01: the pack can also be bought on its own (secondary to Premium).
    sales_open: bool = False
    price: Decimal | None = None
    currency: str = "INR"


class ReadinessAnswer(BaseModel):
    question_id: UUID
    selected: list[int] | None = None
    flagged: bool | None = None  # accepted but not stored (the check has no "flag for review")


class TutorAsk(BaseModel):
    question_id: UUID


class TutorAnswer(BaseModel):
    question_id: UUID
    answer: str
    remaining_today: int
    daily_limit: int


class StudyLesson(BaseModel):
    lesson_id: str
    lesson_title: str
    course_slug: str
    course_title: str


class StudyDomain(BaseModel):
    domain: str
    correct: int
    total: int
    percent: int
    weight: int | None = None
    lessons: list[StudyLesson]


class NextExam(BaseModel):
    id: UUID
    title: str
    reason: str
    in_progress_attempt_id: UUID | None = None


class StudyPlan(BaseModel):
    pass_percent: int
    domains: list[StudyDomain]
    next_exam: NextExam | None
    matched_by: str  # "ai" | "keywords"


class PracticeCard(BaseModel):
    pack_id: UUID
    certification_slug: str
    certification_title: str
    exam_code: str
    exam_count: int
    question_count: int
    pass_percent: int
    premium_enabled: bool
    # Sold on its own too (MT-01): the card adds "or buy just this mock test".
    sales_open: bool = False
    price: Decimal | None = None
    currency: str = "INR"
    access: str | None = None
    latest_percent: int | None = None
    latest_label: str | None = None
    latest_attempt_id: UUID | None = None
    next_available_at: datetime | None = None


class DashboardReadiness(BaseModel):
    """The latest readiness result (any pack), or a pack to start with."""

    card: PracticeCard | None
    has_result: bool


# ---------- helpers ----------

PACK_LOAD = (
    selectinload(MockTestPack.certification),
    selectinload(MockTestPack.exams).selectinload(MockExam.questions),
)


async def _is_member(db: AsyncSession, user: User) -> bool:
    """Premium extras need Premium switched on and a live pass (or admin)."""
    return bool((await get_site_features(db)).premium_enabled) and await has_premium(db, user)


async def _load_readiness(db: AsyncSession, attempt_id: UUID, user: User) -> MockReadinessAttempt:
    attempt = await db.scalar(
        select(MockReadinessAttempt)
        .where(MockReadinessAttempt.id == attempt_id)
        .options(selectinload(MockReadinessAttempt.pack).options(*PACK_LOAD))
        .execution_options(populate_existing=True)
    )
    if attempt is None or (attempt.user_id != user.id and user.role != Role.ADMIN):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Readiness check not found")
    return attempt


def _questions_of(attempt: MockReadinessAttempt) -> list[MockQuestion]:
    by_id = {str(q.id): q for e in attempt.pack.exams for q in e.questions}
    return [by_id[i] for i in attempt.question_ids or [] if i in by_id]


def _domain_order(pack: MockTestPack) -> list[str]:
    return [str(d.get("name")) for d in pack.domains or [] if d.get("name")]


async def _finish(db: AsyncSession, attempt: MockReadinessAttempt, user: User) -> None:
    """Grade, save, then send the results email (to the attempt's owner)."""
    grade_readiness(attempt, _questions_of(attempt), _domain_order(attempt.pack))
    await db.commit()
    owner = user if attempt.user_id == user.id else await db.get(User, attempt.user_id)
    if owner is not None:
        await send_readiness_email(db, attempt, owner, attempt.pack, member=await _is_member(db, owner))


async def _grade_if_expired(db: AsyncSession, attempt: MockReadinessAttempt, user: User) -> None:
    if attempt.submitted_at is None and _now() > attempt.deadline_at + GRACE:
        await _finish(db, attempt, user)


async def _grade_abandoned(db: AsyncSession, user_id: UUID, pack: MockTestPack) -> list[MockReadinessAttempt]:
    """Grade (no commit, no email) every check of this learner and pack whose
    time ran out without a submit. Returns them so the caller can email
    after committing."""
    expired = list(
        await db.scalars(
            select(MockReadinessAttempt)
            .where(
                MockReadinessAttempt.user_id == user_id,
                MockReadinessAttempt.pack_id == pack.id,
                MockReadinessAttempt.submitted_at.is_(None),
                MockReadinessAttempt.deadline_at + GRACE < _now(),
            )
            .options(selectinload(MockReadinessAttempt.pack).options(*PACK_LOAD))
        )
    )
    for attempt in expired:
        grade_readiness(attempt, _questions_of(attempt), _domain_order(attempt.pack))
    return expired


async def _readiness_read(db: AsyncSession, attempt: MockReadinessAttempt, user: User) -> ReadinessAttemptRead:
    from app.api.routes.mock_tests import pack_access

    pack = attempt.pack
    questions = _questions_of(attempt)
    answers = attempt.answers or {}
    base = ReadinessAttemptRead(
        id=attempt.id,
        pack_id=pack.id,
        exam_code=pack.exam_code,
        certification_slug=pack.certification.slug,
        certification_title=pack.certification.title,
        pass_percent=pack.pass_percent,
        started_at=attempt.started_at,
        deadline_at=attempt.deadline_at,
        server_now=_now(),
        submitted_at=attempt.submitted_at,
        answers=answers,
    )
    if attempt.submitted_at is None:
        base.questions = [
            ReadinessQuestion(id=q.id, type=q.type, choose=q.choose, domain=q.domain, prompt=q.prompt, options=q.options)
            for q in questions
        ]
        return base

    def outcome(q: MockQuestion) -> str:
        picked = answers.get(str(q.id), [])
        if not picked:
            return "unanswered"
        return "correct" if is_correct(q, picked) else "incorrect"

    numbered = list(enumerate(questions, 1))
    # Review the most useful three: wrong answers first, then skipped, then right.
    rank = {"incorrect": 0, "unanswered": 1, "correct": 2}
    reviewed_ids = {
        q.id for _n, q in sorted(numbered, key=lambda t: (rank[outcome(t[1])], t[0]))[:READINESS_REVIEWED]
    }
    base.score = attempt.score
    base.total = attempt.total
    base.percent = attempt.percent
    base.label = readiness_label(attempt.percent or 0, pack.pass_percent)
    base.domain_results = attempt.domain_results
    base.weakest_domain = weakest_domain(attempt.domain_results)
    base.reviewed = [
        ReadinessReviewed(
            id=q.id, number=n, type=q.type, choose=q.choose, domain=q.domain, prompt=q.prompt, options=q.options,
            correct=q.correct, selected=answers.get(str(q.id), []), is_correct=outcome(q) == "correct",
            explanation=q.explanation, references=q.references or [],
        )
        for n, q in numbered
        if q.id in reviewed_ids
    ]
    base.locked = [
        ReadinessLocked(id=q.id, number=n, domain=q.domain, prompt=q.prompt, outcome=outcome(q))
        for n, q in numbered
        if q.id not in reviewed_ids
    ]
    owner = user if attempt.user_id == user.id else await db.get(User, attempt.user_id)
    base.access = await pack_access(db, owner, pack.id)
    base.premium_enabled = bool((await get_site_features(db)).premium_enabled)
    from app.api.routes.mock_tests import pack_on_sale

    base.sales_open = pack_on_sale(pack, base.premium_enabled)
    base.price = pack.price
    base.currency = pack.currency
    base.full_exam_count = len(pack.exams)
    base.first_exam_id = pack.exams[0].id if pack.exams else None
    nxt = next_check_at(await _last_started(db, attempt.user_id, pack.id))
    base.next_available_at = nxt if nxt and nxt > _now() and user.role != Role.ADMIN else None
    return base


async def _last_started(db: AsyncSession, user_id: UUID, pack_id: UUID) -> datetime | None:
    """The 7-day wait counts from the latest start of any check (graded,
    abandoned or running), so an unsubmitted check can't skip it."""
    return await db.scalar(
        select(func.max(MockReadinessAttempt.started_at)).where(
            MockReadinessAttempt.user_id == user_id, MockReadinessAttempt.pack_id == pack_id
        )
    )


# ---------- readiness check ----------


@router.post("/mock-tests/{pack_id}/readiness", response_model=ReadinessAttemptRead, status_code=201)
async def start_readiness(
    pack_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> ReadinessAttemptRead:
    pack = await db.scalar(select(MockTestPack).where(MockTestPack.id == pack_id).options(*PACK_LOAD))
    if pack is None or (not pack.is_published and user.role != Role.ADMIN):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mock tests not found")
    # One start at a time per learner (held until the commit below), and the
    # partial unique index uq_mock_readiness_open backs it up.
    await lock_member(db, user.id)
    now = _now()
    graded = await _grade_abandoned(db, user.id, pack)
    running = await db.scalar(
        select(MockReadinessAttempt).where(
            MockReadinessAttempt.user_id == user.id,
            MockReadinessAttempt.pack_id == pack.id,
            MockReadinessAttempt.submitted_at.is_(None),
        )
    )
    refused: str | None = None
    if running is None:
        nxt = next_check_at(await _last_started(db, user.id, pack.id))
        ids = readiness_question_ids(pack)
        if nxt and nxt > now and user.role != Role.ADMIN:
            refused = f"You took this readiness check recently. You can take it again on {india_date(nxt)}."
        elif not ids:
            await db.commit()
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This pack has no questions yet")
        else:
            running = MockReadinessAttempt(
                user_id=user.id, pack_id=pack.id, started_at=now,
                deadline_at=now + timedelta(minutes=READINESS_MINUTES), question_ids=ids, answers={},
            )
            db.add(running)
    try:
        await db.commit()
    except IntegrityError:
        # Another start won the race (another app instance): resume theirs.
        await db.rollback()
        running = await db.scalar(
            select(MockReadinessAttempt).where(
                MockReadinessAttempt.user_id == user.id,
                MockReadinessAttempt.pack_id == pack.id,
                MockReadinessAttempt.submitted_at.is_(None),
            )
        )
        graded = []
        if running is None:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Please try again.") from None
    # Results emails for checks that were abandoned and only graded now.
    for attempt in graded:
        owner = user if attempt.user_id == user.id else await db.get(User, attempt.user_id)
        if owner is not None:
            await send_readiness_email(db, attempt, owner, attempt.pack, member=await _is_member(db, owner))
    if refused:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=refused)
    return await _readiness_read(db, await _load_readiness(db, running.id, user), user)


@router.get("/mock-readiness/{attempt_id}", response_model=ReadinessAttemptRead)
async def get_readiness(
    attempt_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> ReadinessAttemptRead:
    attempt = await _load_readiness(db, attempt_id, user)
    await _grade_if_expired(db, attempt, user)
    return await _readiness_read(db, attempt, user)


@router.put("/mock-readiness/{attempt_id}/answer", status_code=204)
async def save_readiness_answer(
    attempt_id: UUID,
    payload: ReadinessAnswer,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> None:
    attempt = await _load_readiness(db, attempt_id, user)
    if attempt.submitted_at is not None or _now() > attempt.deadline_at + GRACE:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This readiness check has ended")
    question = next((q for q in _questions_of(attempt) if q.id == payload.question_id), None)
    if question is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown question")
    if payload.selected is not None:
        picked = sorted({i for i in payload.selected if 0 <= i < len(question.options)})
        if question.type == "single":
            picked = picked[:1]
        answers = dict(attempt.answers or {})
        if picked:
            answers[str(question.id)] = picked
        else:
            answers.pop(str(question.id), None)
        attempt.answers = answers
        await db.commit()


@router.post("/mock-readiness/{attempt_id}/submit", response_model=ReadinessAttemptRead)
async def submit_readiness(
    attempt_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> ReadinessAttemptRead:
    attempt = await _load_readiness(db, attempt_id, user)
    if attempt.submitted_at is None:
        await _finish(db, attempt, user)
    return await _readiness_read(db, attempt, user)


# ---------- AI tutor ----------


async def _tutor_used_today(db: AsyncSession, user: User) -> int:
    return (
        await db.scalar(
            select(func.count(MockTutorMessage.id)).where(
                MockTutorMessage.user_id == user.id, MockTutorMessage.created_at >= tutor_day_start()
            )
        )
        or 0
    )


async def tutor_state(db: AsyncSession, attempt: MockAttempt, user: User) -> dict | None:
    """For the review screen: None (Premium off), locked (not a member),
    unavailable (no AI model), or available with today's allowance and the
    answers already given for this attempt."""
    if not (await get_site_features(db)).premium_enabled:
        return None
    if not await has_premium(db, user):
        return {"status": "locked", "daily_limit": TUTOR_DAILY_LIMIT}
    if await active_provider(db) is None:
        return {"status": "unavailable", "daily_limit": TUTOR_DAILY_LIMIT}
    answers = {
        str(m.question_id): m.answer
        for m in await db.scalars(select(MockTutorMessage).where(MockTutorMessage.attempt_id == attempt.id))
        if m.answer  # an empty answer is a placeholder (being answered now)
    }
    used = await _tutor_used_today(db, user)
    remaining = TUTOR_DAILY_LIMIT if user.role == Role.ADMIN else max(0, TUTOR_DAILY_LIMIT - used)
    return {"status": "available", "daily_limit": TUTOR_DAILY_LIMIT, "remaining_today": remaining, "answers": answers}


async def _graded_attempt(db: AsyncSession, attempt_id: UUID, user: User) -> MockAttempt:
    from app.api.routes.mock_tests import _grade_if_expired as grade_full_if_expired
    from app.api.routes.mock_tests import _load_attempt

    attempt = await _load_attempt(db, attempt_id, user)
    await grade_full_if_expired(db, attempt)
    if attempt.submitted_at is None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Finish the exam first")
    return attempt


@router.post("/mock-attempts/{attempt_id}/tutor", response_model=TutorAnswer)
async def ask_tutor(
    attempt_id: UUID,
    payload: TutorAsk,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> TutorAnswer:
    # Membership is checked before anything else: no AI call for non-members.
    if not await _is_member(db, user):
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="The AI tutor is part of Premium.")
    attempt = await _graded_attempt(db, attempt_id, user)
    question = next((q for q in attempt.exam.questions if q.id == payload.question_id), None)
    if question is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown question")
    unlimited = user.role == Role.ADMIN
    exam_code = attempt.exam.pack.exam_code
    selected = (attempt.answers or {}).get(str(question.id), [])

    def remaining(n: int) -> int:
        return TUTOR_DAILY_LIMIT if unlimited else max(0, TUTOR_DAILY_LIMIT - n)

    cfg = await active_provider(db)
    # Take today's slot before calling the AI: under the per-learner lock,
    # count today's rows (placeholders included) and insert a placeholder on
    # the (attempt, question) key, then commit (which releases the lock).
    await lock_member(db, user.id)
    now = _now()
    saved = await db.scalar(
        select(MockTutorMessage)
        .where(MockTutorMessage.attempt_id == attempt.id, MockTutorMessage.question_id == question.id)
        .execution_options(populate_existing=True)
    )
    if saved is not None and not saved.answer and saved.created_at + TUTOR_PENDING_STALE < now:
        await db.delete(saved)  # a request that died mid-call
        await db.flush()
        saved = None
    used = await _tutor_used_today(db, user)
    if saved is not None:
        await db.commit()
        if not saved.answer:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The AI tutor is already answering this question. Give it a few seconds.",
            )
        return TutorAnswer(question_id=question.id, answer=saved.answer, remaining_today=remaining(used), daily_limit=TUTOR_DAILY_LIMIT)
    if used >= TUTOR_DAILY_LIMIT and not unlimited:
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"You've asked the AI tutor {TUTOR_DAILY_LIMIT} times today, which is the daily limit. "
                "It resets at midnight (India time). The written explanation is always there."
            ),
        )
    if cfg is None:
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI tutor isn't available right now. The written explanation is below.",
        )
    slot = await db.scalar(
        insert(MockTutorMessage)
        .values(user_id=user.id, attempt_id=attempt.id, question_id=question.id, answer="", created_at=now)
        .on_conflict_do_nothing(constraint="uq_mock_tutor_attempt_question")
        .returning(MockTutorMessage.id)
    )
    await db.commit()
    if slot is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The AI tutor is already answering this question. Give it a few seconds.",
        )

    async def give_back() -> None:
        await db.rollback()
        await db.execute(delete(MockTutorMessage).where(MockTutorMessage.id == slot, MockTutorMessage.answer == ""))
        await db.commit()

    system, user_text = tutor_prompt(exam_code, question, selected)
    try:
        result = await complete(cfg, system, user_text, max_tokens=700)
    except AIProviderError as exc:
        await give_back()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI tutor couldn't answer just now. Please try again in a minute.",
        ) from exc
    except BaseException:
        await give_back()
        raise
    text = (result.text or "").strip()
    if not text:
        await give_back()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI tutor couldn't answer just now. Please try again in a minute.",
        )
    await db.execute(
        update(MockTutorMessage)
        .where(MockTutorMessage.id == slot)
        .values(
            answer=text, provider_name=cfg.name, input_tokens=result.input_tokens, output_tokens=result.output_tokens
        )
    )
    await db.commit()
    return TutorAnswer(question_id=question.id, answer=text, remaining_today=remaining(used + 1), daily_limit=TUTOR_DAILY_LIMIT)


# ---------- study plan ----------


@router.get("/mock-attempts/{attempt_id}/study-plan", response_model=StudyPlan)
async def study_plan(
    attempt_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudyPlan:
    if not await _is_member(db, user):
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="The study plan is part of Premium.")
    attempt = await _graded_attempt(db, attempt_id, user)
    pack = await db.scalar(
        select(MockTestPack).where(MockTestPack.id == attempt.exam.pack_id).options(*PACK_LOAD)
    )
    weights = {str(d.get("name")): int(d.get("weight") or 0) for d in pack.domains or [] if d.get("name")}
    lessons, matched_by = await domain_lessons(db, pack)
    rows = []
    for d in attempt.domain_results or []:
        if not d.get("total"):
            continue
        pct = round(100 * d["correct"] / d["total"])
        rows.append(
            StudyDomain(
                domain=d["domain"], correct=d["correct"], total=d["total"], percent=pct,
                weight=weights.get(d["domain"]), lessons=[StudyLesson(**x) for x in lessons.get(d["domain"], [])],
            )
        )
    # Weakest first; among equals, the domain worth more on the exam.
    rows.sort(key=lambda r: (r.percent, -(r.weight or 0)))

    attempts = list(
        await db.scalars(
            select(MockAttempt).where(
                MockAttempt.user_id == attempt.user_id, MockAttempt.exam_id.in_([e.id for e in pack.exams])
            )
        )
    )
    now = _now()
    next_exam = None
    others = [e for e in pack.exams if e.id != attempt.exam_id]
    if others:
        def best(e: MockExam) -> int | None:
            graded = [a.percent for a in attempts if a.exam_id == e.id and a.percent is not None]
            return max(graded) if graded else None

        def running(e: MockExam) -> UUID | None:
            a = next((a for a in attempts if a.exam_id == e.id and a.submitted_at is None and now <= a.deadline_at + GRACE), None)
            return a.id if a else None

        fresh = [e for e in others if best(e) is None]
        if fresh:
            pick, reason = fresh[0], "New questions you haven't seen yet"
        else:
            pick = min(others, key=lambda e: (best(e) or 0, e.order))
            reason = f"Your lowest score so far ({best(pick)}%)"
        next_exam = NextExam(id=pick.id, title=pick.title, reason=reason, in_progress_attempt_id=running(pick))
    elif pack.exams:
        e = pack.exams[0]
        next_exam = NextExam(id=e.id, title=e.title, reason="Retake it after studying your weakest domain")
    return StudyPlan(pass_percent=pack.pass_percent, domains=rows, next_exam=next_exam, matched_by=matched_by)


# ---------- placement ----------


async def _practice_card(db: AsyncSession, pack: MockTestPack, user: User | None) -> PracticeCard:
    from app.api.routes.mock_tests import pack_access, pack_on_sale

    premium_on = bool((await get_site_features(db)).premium_enabled)
    card = PracticeCard(
        pack_id=pack.id,
        certification_slug=pack.certification.slug,
        certification_title=pack.certification.title,
        exam_code=pack.exam_code,
        exam_count=len(pack.exams),
        question_count=sum(len(e.questions) for e in pack.exams),
        pass_percent=pack.pass_percent,
        premium_enabled=premium_on,
        sales_open=pack_on_sale(pack, premium_on),
        price=pack.price,
        currency=pack.currency,
    )
    if user is None:
        return card
    card.access = await pack_access(db, user, pack.id)
    latest = await db.scalar(
        select(MockReadinessAttempt)
        .where(
            MockReadinessAttempt.user_id == user.id,
            MockReadinessAttempt.pack_id == pack.id,
            MockReadinessAttempt.submitted_at.is_not(None),
        )
        .order_by(MockReadinessAttempt.submitted_at.desc())
        .limit(1)
    )
    if latest is not None:
        card.latest_percent = latest.percent
        card.latest_label = readiness_label(latest.percent or 0, pack.pass_percent)
        card.latest_attempt_id = latest.id
        nxt = next_check_at(await _last_started(db, user.id, pack.id))
        if nxt and nxt > _now() and user.role != Role.ADMIN:
            card.next_available_at = nxt
    return card


@router.get("/mock-tests/for-course/{course_id}", response_model=PracticeCard | None)
async def practice_for_course(
    course_id: UUID,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> PracticeCard | None:
    pack = await db.scalar(practice_pack_query(course_id).options(*PACK_LOAD))
    return await _practice_card(db, pack, user) if pack else None


def practice_pack_query(course_id: UUID):
    """The published pack a course's "Practice for <exam>" card offers.

    A course can be a step in several certification tracks (the SAA-C03 course is
    also step 2 of the SAP-C03 track), so prefer the track where it is the LAST
    step: that is the exam the course prepares for. Otherwise the earliest step. Ties go to the shorter track
    (the more specific exam), then the exam code, so the answer is stable.
    """
    last_step = (
        select(
            CertificationCourse.certification_id,
            func.max(CertificationCourse.order).label("last_order"),
            func.count().label("steps"),
        )
        .group_by(CertificationCourse.certification_id)
        .subquery()
    )
    return (
        select(MockTestPack)
        .join(CertificationCourse, CertificationCourse.certification_id == MockTestPack.certification_id)
        .join(last_step, last_step.c.certification_id == CertificationCourse.certification_id)
        .join(Certification, Certification.id == MockTestPack.certification_id)
        .where(
            CertificationCourse.course_id == course_id,
            MockTestPack.is_published.is_(True),
            Certification.status == CertificationStatus.PUBLISHED,
        )
        .order_by(
            (CertificationCourse.order == last_step.c.last_order).desc(),
            CertificationCourse.order,
            last_step.c.steps,
            MockTestPack.exam_code,
        )
        .limit(1)
    )


@router.get("/student/mock-readiness", response_model=DashboardReadiness)
async def my_readiness(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> DashboardReadiness:
    latest = await db.scalar(
        select(MockReadinessAttempt)
        .join(MockTestPack, MockTestPack.id == MockReadinessAttempt.pack_id)
        .where(
            MockReadinessAttempt.user_id == user.id,
            MockReadinessAttempt.submitted_at.is_not(None),
            MockTestPack.is_published.is_(True),
        )
        .order_by(MockReadinessAttempt.submitted_at.desc())
        .limit(1)
    )
    if latest is not None:
        pack = await db.scalar(select(MockTestPack).where(MockTestPack.id == latest.pack_id).options(*PACK_LOAD))
        return DashboardReadiness(card=await _practice_card(db, pack, user), has_result=True)
    # No result yet: a pack for a certification tied to one of their courses, else any.
    pack = await db.scalar(
        select(MockTestPack)
        .join(CertificationCourse, CertificationCourse.certification_id == MockTestPack.certification_id)
        .join(Enrollment, Enrollment.course_id == CertificationCourse.course_id)
        .where(Enrollment.user_id == user.id, MockTestPack.is_published.is_(True))
        .limit(1)
        .options(*PACK_LOAD)
    )
    if pack is None:
        pack = await db.scalar(
            select(MockTestPack)
            .join(Certification, Certification.id == MockTestPack.certification_id)
            .where(MockTestPack.is_published.is_(True))
            .order_by(MockTestPack.created_at)
            .limit(1)
            .options(*PACK_LOAD)
        )
    return DashboardReadiness(card=await _practice_card(db, pack, user) if pack else None, has_result=False)
