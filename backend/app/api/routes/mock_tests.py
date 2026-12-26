"""Mock exams (see app/models/mock_test.py).

Public:   GET  /api/mock-tests                     published packs
          GET  /api/mock-tests/{cert_slug}          one pack: overview, domains, up to 25 public questions
                                                    with answers (the samples + topic-page ones, SEO-27), FAQ, related courses (+ access, attempts and
                                                    readiness check status when signed in)
          GET  /api/mock-tests/{cert_slug}/practice/{domain_slug}
                                                    public practice questions for one exam domain,
                                                    with answers (P6-05; not in the readiness set
                                                    or the samples)
Learner:  POST /api/mock-tests/{pack_id}/order      buy (Razorpay; verify via /api/orders/{id}/verify).
                                                    With Premium on, only packs sold on their own
                                                    (sold_separately, price > 0; MT-01); otherwise 409.
                                                    Past buyers keep access.
          POST /api/mock-tests/{pack_id}/redeem-credit  unlock with a referral credit (not a sale, so it
                                                    works with Premium on too)
          POST /api/mock-exams/{exam_id}/attempts   start (or resume the running attempt)
          GET  /api/mock-attempts/{id}              questions + saved answers, or the graded result
          PUT  /api/mock-attempts/{id}/answer       save one answer / flag
          POST /api/mock-attempts/{id}/submit       grade
Admin:    GET  /api/admin/mock-tests, PATCH /api/admin/mock-tests/{pack_id}
          GET  /api/admin/mock-tests/{pack_id}      detail: exams, stats, attempts, buyers
          GET  /api/admin/mock-exams/{id}/questions; POST to add; PUT/DELETE /api/admin/mock-questions/{id}
          POST /api/admin/mock-tests/import         upload a pack JSON

Correct answers and explanations never leave the server before an attempt
is graded. An attempt past its deadline is graded on the next read, with
whatever was saved.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import get_settings
from app.core.deps import get_current_user_optional, require_role
from app.core.public_cache import invalidate
from app.database import get_db
from app.models.certification import Certification, CertificationCourse
from app.models.course import Course, CourseStatus
from app.models.mock_test import MockAttempt, MockExam, MockQuestion, MockTestPack
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus
from app.models.user import Role, User
from app.schemas.order import OrderCreateResponse
from app.services.razorpay_client import create_order_async as create_razorpay_order
from app.services.premium import has_premium
from app.services.mock_readiness import (
    PRACTICE_SITEMAP_CACHE,
    READINESS_MINUTES,
    READINESS_QUESTIONS,
    landing_questions,
    next_check_at,
    practice_sets,
    readiness_label,
)
from app.services.referrals import referral_stats
from app.services.site_features import ensure_store_open_or_member, get_site_features

router = APIRouter(prefix="/api", tags=["mock-tests"])

# A little slack for the final autosave racing the clock.
GRACE = timedelta(seconds=30)


def _now() -> datetime:
    return datetime.now(timezone.utc)


# ---------- schemas ----------


class ExamSummary(BaseModel):
    id: UUID
    title: str
    question_count: int
    best_percent: int | None = None
    attempts: int = 0
    in_progress_attempt_id: UUID | None = None


class AttemptSummary(BaseModel):
    id: UUID
    exam_id: UUID
    exam_title: str
    started_at: datetime
    submitted_at: datetime | None
    percent: int | None
    passed: bool | None


class ReadinessSummary(BaseModel):
    id: UUID
    started_at: datetime
    submitted_at: datetime | None
    score: int | None
    total: int | None
    percent: int | None
    label: str | None


class ReadinessStatus(BaseModel):
    """The free readiness check for one pack, for the signed-in learner."""

    question_count: int = READINESS_QUESTIONS
    duration_minutes: int = READINESS_MINUTES
    latest: ReadinessSummary | None = None
    running_attempt_id: UUID | None = None
    next_available_at: datetime | None = None
    can_start: bool = True


class SampleQuestion(BaseModel):
    id: UUID
    type: str
    choose: int
    domain: str | None
    prompt: str
    options: list[str]
    correct: list[int]
    explanation: str | None
    references: list[dict]


class PracticeDomain(BaseModel):
    """An exam domain with a public practice page (P6-05)."""

    name: str
    slug: str
    weight: float
    question_count: int


class PracticePage(BaseModel):
    """GET /api/mock-tests/{cert_slug}/practice/{domain_slug}."""

    pack_id: UUID
    certification_slug: str
    certification_title: str
    exam_code: str
    pass_percent: int
    exam_count: int
    total_questions: int
    premium_enabled: bool
    domain: PracticeDomain
    questions: list[SampleQuestion]
    # Every domain with a practice page, this one included, in exam order.
    domains: list[PracticeDomain]
    # The signed-in learner's readiness check (so the page can start it).
    readiness: ReadinessStatus | None = None


class RelatedCourse(BaseModel):
    slug: str
    title: str
    thumbnail_url: str | None = None
    stage: str | None = None


class PackRead(BaseModel):
    id: UUID
    certification_slug: str
    certification_title: str
    exam_code: str
    price: Decimal
    currency: str
    duration_minutes: int
    pass_percent: int
    domains: list[dict]
    exams: list[ExamSummary]
    owned: bool = False
    # How a signed-in learner has the full exams: "admin", "premium" or
    # "purchased" (a pack bought before mock tests joined Premium); None = no access.
    access: str | None = None
    # Premium switched on for the site: mock tests are part of Premium. The pack
    # is also for sale on its own (sales_open) when Premium is off, or when it's
    # sold separately at a price above 0 (MT-01).
    premium_enabled: bool = False
    sales_open: bool = False
    # Free packs this learner can unlock from referrals (signed-in only,
    # and only while packs are sold).
    referral_credits: int = 0
    recent_attempts: list[AttemptSummary] = []
    readiness: ReadinessStatus | None = None
    # Public detail page (GET /api/mock-tests/{slug} only).
    certification_description: str | None = None
    exam_facts: dict[str, str] = {}
    faqs: list[dict] = []
    samples: list[SampleQuestion] = []
    practice_domains: list[PracticeDomain] = []
    related_courses: list[RelatedCourse] = []
    # Exam code, certification title and official names: job pages use these
    # to spot a job that asks for this certification.
    match_terms: list[str] = []


class QuestionPublic(BaseModel):
    id: UUID
    type: str
    choose: int
    domain: str | None
    prompt: str
    options: list[str]


class QuestionResult(QuestionPublic):
    correct: list[int]
    selected: list[int]
    is_correct: bool
    explanation: str | None
    references: list[dict]


class AttemptRead(BaseModel):
    id: UUID
    exam_id: UUID
    exam_title: str
    exam_code: str
    certification_slug: str
    pass_percent: int
    started_at: datetime
    deadline_at: datetime
    server_now: datetime
    submitted_at: datetime | None
    answers: dict[str, list[int]]
    flagged: list[str]
    questions: list[QuestionPublic] | None = None
    # Graded only:
    score: int | None = None
    total: int | None = None
    percent: int | None = None
    scaled_score: int | None = None
    passed: bool | None = None
    domain_results: list[dict] | None = None
    results: list[QuestionResult] | None = None
    # Premium extras on the review screen (graded only): the AI tutor and the
    # study plan. "available" = a member can use it; "locked" = a learner
    # without Premium (shown a locked button); None = switched off.
    tutor: dict | None = None
    study_plan: str | None = None


class AnswerSave(BaseModel):
    question_id: UUID
    selected: list[int] | None = None
    flagged: bool | None = None


class PackAdminRead(BaseModel):
    id: UUID
    certification_title: str
    certification_slug: str
    exam_code: str
    price: Decimal
    is_published: bool
    exam_count: int
    question_count: int
    buyers: int
    premium_enabled: bool = False
    sold_separately: bool = True


class PackAdminUpdate(BaseModel):
    price: Decimal | None = Field(default=None, ge=0)
    sold_separately: bool | None = None
    is_published: bool | None = None
    duration_minutes: int | None = Field(default=None, ge=1)
    pass_percent: int | None = Field(default=None, ge=1, le=100)


# ---------- helpers ----------

PACK_OPTIONS = (
    selectinload(MockTestPack.certification).selectinload(Certification.tools),
    selectinload(MockTestPack.exams).selectinload(MockExam.questions),
)


async def pack_access(db: AsyncSession, user: User | None, pack_id: UUID) -> str | None:
    """How this user has the pack's full exams: "admin", "premium",
    "purchased" (a PAID order: kept for good), or None."""
    if user is None:
        return None
    if user.role == Role.ADMIN:
        return "admin"
    # Premium includes every mock-test pack.
    if (await get_site_features(db)).premium_enabled and await has_premium(db, user):
        return "premium"
    bought = await db.scalar(
        select(Order.id).where(
            Order.user_id == user.id,
            Order.mock_test_pack_id == pack_id,
            Order.status == OrderStatus.PAID,
        ).limit(1)
    )
    return "purchased" if bought is not None else None


async def user_owns_pack(db: AsyncSession, user: User | None, pack_id: UUID) -> bool:
    return await pack_access(db, user, pack_id) is not None


PREMIUM_ONLY = (
    "This mock test is included in Premium and isn't sold on its own. "
    "Get Premium to unlock every mock test."
)


def pack_on_sale(pack: MockTestPack, premium_enabled: bool) -> bool:
    """Whether the pack can be bought on its own: always while Premium is off
    (the old flow); with Premium on, when it's sold separately at a price (MT-01)."""
    if not premium_enabled:
        return True
    return bool(pack.sold_separately) and pack.price > 0


async def _refuse_sale_unless_on_sale(db: AsyncSession, pack: MockTestPack) -> None:
    if not pack_on_sale(pack, bool((await get_site_features(db)).premium_enabled)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=PREMIUM_ONLY)


def _is_correct(question: MockQuestion, selected: list[int]) -> bool:
    return sorted(set(selected)) == sorted(set(question.correct))


def grade(attempt: MockAttempt, questions: list[MockQuestion], pass_percent: int) -> None:
    score = 0
    domains: dict[str, list[int]] = {}
    for q in questions:
        ok = _is_correct(q, attempt.answers.get(str(q.id), []))
        score += ok
        d = domains.setdefault(q.domain or "General", [0, 0])
        d[0] += ok
        d[1] += 1
    total = len(questions)
    attempt.score = score
    attempt.total = total
    attempt.percent = round(100 * score / total) if total else 0
    attempt.passed = attempt.percent >= pass_percent
    attempt.domain_results = [{"domain": k, "correct": v[0], "total": v[1]} for k, v in domains.items()]
    attempt.submitted_at = min(_now(), attempt.deadline_at)


async def _load_attempt(db: AsyncSession, attempt_id: UUID, user: User) -> MockAttempt:
    attempt = await db.scalar(
        select(MockAttempt)
        .where(MockAttempt.id == attempt_id)
        .options(
            selectinload(MockAttempt.exam).selectinload(MockExam.questions),
            selectinload(MockAttempt.exam).selectinload(MockExam.pack).selectinload(MockTestPack.certification),
        )
        .execution_options(populate_existing=True)
    )
    if attempt is None or (attempt.user_id != user.id and user.role != Role.ADMIN):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")
    return attempt


async def _grade_if_expired(db: AsyncSession, attempt: MockAttempt) -> None:
    if attempt.submitted_at is None and _now() > attempt.deadline_at + GRACE:
        grade(attempt, attempt.exam.questions, attempt.exam.pack.pass_percent)
        await db.commit()


def _attempt_read(attempt: MockAttempt, extras: dict | None = None) -> AttemptRead:
    exam = attempt.exam
    pack = exam.pack
    base = AttemptRead(
        id=attempt.id,
        exam_id=exam.id,
        exam_title=exam.title,
        exam_code=pack.exam_code,
        certification_slug=pack.certification.slug,
        pass_percent=pack.pass_percent,
        started_at=attempt.started_at,
        deadline_at=attempt.deadline_at,
        server_now=_now(),
        submitted_at=attempt.submitted_at,
        answers=attempt.answers or {},
        flagged=attempt.flagged or [],
    )
    public = [
        QuestionPublic(id=q.id, type=q.type, choose=q.choose, domain=q.domain, prompt=q.prompt, options=q.options)
        for q in exam.questions
    ]
    if attempt.submitted_at is None:
        base.questions = public
        return base
    base.score = attempt.score
    base.total = attempt.total
    base.percent = attempt.percent
    # AWS-style 100-1000 scale (720 = the 72% pass mark); an estimate only.
    base.scaled_score = max(100, min(1000, (attempt.percent or 0) * 10))
    base.passed = attempt.passed
    base.domain_results = attempt.domain_results
    base.results = [
        QuestionResult(
            **p.model_dump(),
            correct=q.correct,
            selected=(attempt.answers or {}).get(str(q.id), []),
            is_correct=_is_correct(q, (attempt.answers or {}).get(str(q.id), [])),
            explanation=q.explanation,
            references=q.references or [],
        )
        for p, q in zip(public, exam.questions)
    ]
    if extras:
        base.tutor = extras.get("tutor")
        base.study_plan = extras.get("study_plan")
    return base


async def readiness_status(db: AsyncSession, pack: MockTestPack, user: User) -> ReadinessStatus:
    from app.models.mock_test import MockReadinessAttempt

    rows = list(
        await db.scalars(
            select(MockReadinessAttempt)
            .where(MockReadinessAttempt.user_id == user.id, MockReadinessAttempt.pack_id == pack.id)
            .order_by(MockReadinessAttempt.started_at.desc())
            .limit(10)
        )
    )
    now = _now()
    running = next((r for r in rows if r.submitted_at is None and now <= r.deadline_at + GRACE), None)
    done = sorted((r for r in rows if r.submitted_at is not None), key=lambda r: r.submitted_at, reverse=True)
    latest = done[0] if done else None
    # The 7-day wait counts from the latest start of any check (rows are newest first).
    next_at = next_check_at(rows[0].started_at) if rows else None
    if user.role == Role.ADMIN:
        next_at = None  # admins can always try it
    waiting = bool(next_at and next_at > now)
    return ReadinessStatus(
        latest=ReadinessSummary(
            id=latest.id,
            started_at=latest.started_at,
            submitted_at=latest.submitted_at,
            score=latest.score,
            total=latest.total,
            percent=latest.percent,
            label=readiness_label(latest.percent or 0, pack.pass_percent),
        )
        if latest
        else None,
        running_attempt_id=running.id if running else None,
        next_available_at=next_at if waiting else None,
        can_start=running is not None or not waiting,
    )


def _match_terms(pack: MockTestPack) -> list[str]:
    terms = [pack.exam_code, pack.certification.title, *[t.name for t in pack.certification.cert_items]]
    out: list[str] = []
    for t in terms:
        t = (t or "").strip()
        if len(t) >= 4 and t.lower() not in {o.lower() for o in out}:
            out.append(t)
    return out


async def _pack_read(db: AsyncSession, pack: MockTestPack, user: User | None, *, detail: bool = False) -> PackRead:
    premium_enabled = bool((await get_site_features(db)).premium_enabled)
    access = await pack_access(db, user, pack.id)
    owned = access is not None
    attempts: list[MockAttempt] = []
    if user is not None:
        attempts = list(
            await db.scalars(
                select(MockAttempt)
                .where(MockAttempt.user_id == user.id, MockAttempt.exam_id.in_([e.id for e in pack.exams]))
                .order_by(MockAttempt.started_at.desc())
            )
        )
    credits = 0
    if user is not None and not owned:  # credits stay usable while Premium is on
        credits = (await referral_stats(db, user))["credits_available"]
    titles = {e.id: e.title for e in pack.exams}
    exams = []
    for e in pack.exams:
        mine = [a for a in attempts if a.exam_id == e.id]
        graded = [a.percent for a in mine if a.percent is not None]
        running = next(
            (a for a in mine if a.submitted_at is None and _now() <= a.deadline_at + GRACE), None
        )
        exams.append(
            ExamSummary(
                id=e.id,
                title=e.title,
                question_count=len(e.questions),
                best_percent=max(graded) if graded else None,
                attempts=len([a for a in mine if a.submitted_at is not None]),
                in_progress_attempt_id=running.id if running else None,
            )
        )
    out = PackRead(
        id=pack.id,
        certification_slug=pack.certification.slug,
        certification_title=pack.certification.title,
        exam_code=pack.exam_code,
        price=pack.price,
        currency=pack.currency,
        duration_minutes=pack.duration_minutes,
        pass_percent=pack.pass_percent,
        domains=pack.domains or [],
        exams=exams,
        owned=owned,
        access=access,
        premium_enabled=premium_enabled,
        sales_open=pack_on_sale(pack, premium_enabled),
        referral_credits=credits,
        match_terms=_match_terms(pack),
        recent_attempts=[
            AttemptSummary(
                id=a.id,
                exam_id=a.exam_id,
                exam_title=titles.get(a.exam_id, ""),
                started_at=a.started_at,
                submitted_at=a.submitted_at,
                percent=a.percent,
                passed=a.passed,
            )
            for a in attempts[:10]
        ],
    )
    if user is not None:
        out.readiness = await readiness_status(db, pack, user)
    if detail:
        cert = pack.certification
        out.certification_description = cert.description
        out.exam_facts = {
            k: v
            for k, v in {
                "duration": cert.exam_duration,
                "questions": cert.exam_questions,
                "fee": cert.exam_fee,
                "delivery": cert.exam_delivery,
                "official_url": cert.official_url,
            }.items()
            if v
        }
        out.faqs = [f for f in cert.faqs or [] if isinstance(f, dict) and f.get("question") and f.get("answer")]
        out.samples = [_sample(q) for q in landing_questions(pack)]
        out.practice_domains = _practice_domains(pack)
        rows = (
            await db.execute(
                select(Course, CertificationCourse.stage)
                .join(CertificationCourse, CertificationCourse.course_id == Course.id)
                .where(CertificationCourse.certification_id == cert.id, Course.status == CourseStatus.PUBLISHED)
                .order_by(CertificationCourse.order)
                .limit(6)
            )
        ).all()
        out.related_courses = [
            RelatedCourse(slug=c.slug, title=c.title, thumbnail_url=c.thumbnail_url, stage=stage) for c, stage in rows
        ]
    return out


def _sample(q: MockQuestion) -> SampleQuestion:
    return SampleQuestion(
        id=q.id, type=q.type, choose=q.choose, domain=q.domain, prompt=q.prompt, options=q.options,
        correct=q.correct, explanation=q.explanation, references=q.references or [],
    )


def _practice_domains(pack: MockTestPack) -> list[PracticeDomain]:
    return [
        PracticeDomain(name=name, slug=slug, weight=weight, question_count=len(qs))
        for name, slug, weight, qs in practice_sets(pack)
    ]


async def _published_pack(db: AsyncSession, cert_slug: str, user: User | None) -> MockTestPack:
    pack = await db.scalar(
        select(MockTestPack)
        .join(Certification, Certification.id == MockTestPack.certification_id)
        .where(Certification.slug == cert_slug)
        .options(*PACK_OPTIONS)
    )
    if pack is None or (not pack.is_published and (user is None or user.role != Role.ADMIN)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mock tests not found")
    return pack


# ---------- public ----------


@router.get("/mock-tests", response_model=list[PackRead])
async def list_packs(db: AsyncSession = Depends(get_db)) -> list[PackRead]:
    packs = await db.scalars(select(MockTestPack).where(MockTestPack.is_published.is_(True)).options(*PACK_OPTIONS))
    out = [await _pack_read(db, p, None) for p in packs]
    return sorted(out, key=lambda p: p.certification_title)


@router.get("/mock-tests/{cert_slug}", response_model=PackRead)
async def get_pack(
    cert_slug: str,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> PackRead:
    pack = await _published_pack(db, cert_slug, user)
    return await _pack_read(db, pack, user, detail=True)


@router.get("/mock-tests/{cert_slug}/practice/{domain_slug}", response_model=PracticePage)
async def get_practice_page(
    cert_slug: str,
    domain_slug: str,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> PracticePage:
    pack = await _published_pack(db, cert_slug, user)
    sets = practice_sets(pack)
    current = next((s for s in sets if s[1] == domain_slug), None)
    if current is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Practice questions not found")
    name, slug, weight, questions = current
    return PracticePage(
        pack_id=pack.id,
        certification_slug=pack.certification.slug,
        certification_title=pack.certification.title,
        exam_code=pack.exam_code,
        pass_percent=pack.pass_percent,
        exam_count=len(pack.exams),
        total_questions=sum(len(e.questions) for e in pack.exams),
        premium_enabled=bool((await get_site_features(db)).premium_enabled),
        domain=PracticeDomain(name=name, slug=slug, weight=weight, question_count=len(questions)),
        questions=[_sample(q) for q in questions],
        domains=[PracticeDomain(name=n, slug=s, weight=w, question_count=len(qs)) for n, s, w, qs in sets],
        readiness=await readiness_status(db, pack, user) if user is not None else None,
    )


# ---------- buying ----------


@router.post("/mock-tests/{pack_id}/order", response_model=OrderCreateResponse, status_code=201)
async def order_pack(
    pack_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> OrderCreateResponse:
    await ensure_store_open_or_member(db, user)  # P6-26
    pack = await db.get(MockTestPack, pack_id)
    if pack is None or not pack.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mock tests not found")
    await _refuse_sale_unless_on_sale(db, pack)
    if await user_owns_pack(db, user, pack.id):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You already have these mock tests")

    # Two tabs or a retry shouldn't create a second charge: hand back the learner's open
    # Razorpay order for this pack (same price, under 30 minutes old) instead of a new one.
    pending = await db.scalar(
        select(RazorpayPayment)
        .join(Order, RazorpayPayment.order_id == Order.id)
        .where(
            Order.user_id == user.id,
            Order.mock_test_pack_id == pack.id,
            Order.status == OrderStatus.CREATED,
            Order.amount == pack.price,
            Order.created_at > _now() - timedelta(minutes=30),
        )
        .order_by(Order.created_at.desc())
        .limit(1)
    )
    if pending is not None and pack.price > 0:
        order = await db.get(Order, pending.order_id)
        return OrderCreateResponse(
            status="pending",
            order_id=order.id,
            amount=order.amount,
            currency=order.currency,
            razorpay_order_id=pending.razorpay_order_id,
            razorpay_key_id=get_settings().razorpay_key_id,
        )

    if pack.price == 0:
        order = Order(
            user_id=user.id, mock_test_pack_id=pack.id, amount=0, currency=pack.currency,
            status=OrderStatus.PAID, payment_method=PaymentMethod.FREE, paid_at=_now(),
        )
        db.add(order)
        await db.commit()
        return OrderCreateResponse(status="free", order_id=order.id, amount=order.amount, currency=order.currency)

    order = Order(
        user_id=user.id, mock_test_pack_id=pack.id, amount=pack.price, currency=pack.currency,
        status=OrderStatus.CREATED, payment_method=PaymentMethod.RAZORPAY,
    )
    db.add(order)
    await db.flush()
    razorpay_order = await create_razorpay_order(int(pack.price * 100), pack.currency, receipt=str(order.id))
    db.add(
        RazorpayPayment(
            order_id=order.id,
            razorpay_order_id=razorpay_order["id"],
            status=RazorpayPaymentStatus.CREATED,
            raw_payload=razorpay_order,
        )
    )
    await db.commit()
    return OrderCreateResponse(
        status="pending",
        order_id=order.id,
        amount=order.amount,
        currency=order.currency,
        razorpay_order_id=razorpay_order["id"],
        razorpay_key_id=get_settings().razorpay_key_id,
    )


@router.post("/mock-tests/{pack_id}/redeem-credit", response_model=OrderCreateResponse, status_code=201)
async def redeem_referral_credit(
    pack_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> OrderCreateResponse:
    """Unlocks a pack for good with a free mock-test credit earned from
    referrals. Not a sale, so it stays open while Premium is on (credits
    already earned must stay usable); the AI tutor and study plan still
    need Premium."""
    pack = await db.get(MockTestPack, pack_id)
    if pack is None or not pack.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mock tests not found")
    if await user_owns_pack(db, user, pack.id):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You already have these mock tests")
    if (await referral_stats(db, user))["credits_available"] < 1:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You don't have a free mock-test credit yet")
    order = Order(
        user_id=user.id, mock_test_pack_id=pack.id, amount=0, currency=pack.currency,
        status=OrderStatus.PAID, payment_method=PaymentMethod.FREE, paid_at=_now(), referral_credit=True,
    )
    db.add(order)
    await db.commit()
    return OrderCreateResponse(status="free", order_id=order.id, amount=order.amount, currency=order.currency)


# ---------- taking ----------


@router.post("/mock-exams/{exam_id}/attempts", response_model=AttemptRead, status_code=201)
async def start_attempt(
    exam_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AttemptRead:
    exam = await db.get(MockExam, exam_id, options=(selectinload(MockExam.pack),))
    if exam is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    if not await user_owns_pack(db, user, exam.pack_id):
        premium_on = bool((await get_site_features(db)).premium_enabled)
        if not premium_on:
            detail = "Buy the mock tests to start this exam"
        elif pack_on_sale(exam.pack, premium_on):
            detail = "Full mock exams are part of Premium. Get Premium, or buy just this mock test, to start this exam."
        else:
            detail = "Full mock exams are part of Premium. Get Premium to start this exam."
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=detail)

    running = await db.scalar(
        select(MockAttempt).where(
            MockAttempt.user_id == user.id,
            MockAttempt.exam_id == exam.id,
            MockAttempt.submitted_at.is_(None),
            MockAttempt.deadline_at + GRACE >= _now(),
        )
    )
    if running is None:
        now = _now()
        running = MockAttempt(
            user_id=user.id, exam_id=exam.id, started_at=now,
            deadline_at=now + timedelta(minutes=exam.pack.duration_minutes), answers={}, flagged=[],
        )
        db.add(running)
        await db.commit()
    return _attempt_read(await _load_attempt(db, running.id, user))


@router.get("/mock-attempts/{attempt_id}", response_model=AttemptRead)
async def get_attempt(
    attempt_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AttemptRead:
    attempt = await _load_attempt(db, attempt_id, user)
    await _grade_if_expired(db, attempt)
    return _attempt_read(attempt, await review_extras(db, attempt, user))


@router.put("/mock-attempts/{attempt_id}/answer", status_code=204)
async def save_answer(
    attempt_id: UUID,
    payload: AnswerSave,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> None:
    attempt = await _load_attempt(db, attempt_id, user)
    if attempt.submitted_at is not None or _now() > attempt.deadline_at + GRACE:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This attempt has ended")
    question = next((q for q in attempt.exam.questions if q.id == payload.question_id), None)
    if question is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown question")
    key = str(question.id)
    if payload.selected is not None:
        picked = sorted({i for i in payload.selected if 0 <= i < len(question.options)})
        if question.type == "single":
            picked = picked[:1]
        answers = dict(attempt.answers or {})
        if picked:
            answers[key] = picked
        else:
            answers.pop(key, None)
        attempt.answers = answers
    if payload.flagged is not None:
        flagged = set(attempt.flagged or [])
        flagged.add(key) if payload.flagged else flagged.discard(key)
        attempt.flagged = sorted(flagged)
    await db.commit()


@router.post("/mock-attempts/{attempt_id}/submit", response_model=AttemptRead)
async def submit_attempt(
    attempt_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AttemptRead:
    attempt = await _load_attempt(db, attempt_id, user)
    if attempt.submitted_at is None:
        grade(attempt, attempt.exam.questions, attempt.exam.pack.pass_percent)
        await db.commit()
    return _attempt_read(attempt, await review_extras(db, attempt, user))


async def review_extras(db: AsyncSession, attempt: MockAttempt, user: User) -> dict | None:
    """AI tutor and study plan state for a graded attempt (endpoints in
    routes/mock_readiness.py)."""
    if attempt.submitted_at is None:
        return None
    from app.api.routes.mock_readiness import tutor_state

    tutor = await tutor_state(db, attempt, user)
    plan = None
    if (await get_site_features(db)).premium_enabled:
        plan = "available" if await has_premium(db, user) else "locked"
    return {"tutor": tutor, "study_plan": plan}


# ---------- admin ----------


@router.get("/admin/mock-tests", response_model=list[PackAdminRead])
async def admin_list_packs(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[PackAdminRead]:
    packs = list(await db.scalars(select(MockTestPack).options(*PACK_OPTIONS)))
    premium_enabled = bool((await get_site_features(db)).premium_enabled)
    buyers = dict(
        (
            await db.execute(
                select(Order.mock_test_pack_id, func.count(func.distinct(Order.user_id)))
                .where(Order.mock_test_pack_id.is_not(None), Order.status == OrderStatus.PAID)
                .group_by(Order.mock_test_pack_id)
            )
        ).all()
    )
    return sorted(
        [
            PackAdminRead(
                id=p.id,
                certification_title=p.certification.title,
                certification_slug=p.certification.slug,
                exam_code=p.exam_code,
                price=p.price,
                is_published=p.is_published,
                exam_count=len(p.exams),
                question_count=sum(len(e.questions) for e in p.exams),
                buyers=buyers.get(p.id, 0),
                premium_enabled=premium_enabled,
                sold_separately=bool(p.sold_separately),
            )
            for p in packs
        ],
        key=lambda p: p.certification_title,
    )


@router.patch("/admin/mock-tests/{pack_id}", response_model=PackAdminRead)
async def admin_update_pack(
    pack_id: UUID,
    payload: PackAdminUpdate,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> PackAdminRead:
    pack = await db.get(MockTestPack, pack_id)
    if pack is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pack not found")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(pack, field, value)
    await db.commit()
    invalidate(PRACTICE_SITEMAP_CACHE)
    return next(p for p in await admin_list_packs(admin, db) if p.id == pack_id)


# ---------- admin: pack detail, questions, attempts, import ----------


class QuestionAdmin(BaseModel):
    id: UUID | None = None
    type: str = Field(default="single", pattern="^(single|multiple)$")
    choose: int = Field(default=1, ge=1)
    domain: str | None = None
    prompt: str = Field(min_length=3)
    options: list[str] = Field(min_length=2, max_length=8)
    correct: list[int] = Field(min_length=1)
    explanation: str | None = None
    references: list[dict] = []


def _check_question(q: QuestionAdmin) -> None:
    from app.services.mock_import import validate

    problems = validate("question", {"certification_slug": "-", "exam_code": "-", "duration_minutes": 1, "exams": [
        {"title": "-", "questions": [q.model_dump() | {"choose": len(set(q.correct)) if q.type == "multiple" else None}]}
    ]})
    problems = [p.split("› Q1: ", 1)[-1] for p in problems]
    if any(not o.strip() for o in q.options):
        problems.append("options can't be empty")
    if problems:
        raise HTTPException(status_code=422, detail="; ".join(problems))


@router.get("/admin/mock-tests/{pack_id}")
async def admin_pack_detail(
    pack_id: UUID, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> dict:
    pack = await db.scalar(select(MockTestPack).where(MockTestPack.id == pack_id).options(*PACK_OPTIONS))
    if pack is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pack not found")
    exam_ids = [e.id for e in pack.exams]
    attempts = list(
        await db.scalars(
            select(MockAttempt)
            .where(MockAttempt.exam_id.in_(exam_ids))
            .options(selectinload(MockAttempt.user))
            .order_by(MockAttempt.started_at.desc())
        )
    ) if exam_ids else []
    graded = [a for a in attempts if a.percent is not None]

    def stats(items: list[MockAttempt]) -> dict:
        done = [a for a in items if a.percent is not None]
        return {
            "attempts": len(items),
            "completed": len(done),
            "avg_percent": round(sum(a.percent for a in done) / len(done)) if done else None,
            "pass_rate": round(100 * sum(1 for a in done if a.passed) / len(done)) if done else None,
        }

    orders = (
        await db.execute(
            select(Order, User)
            .join(User, User.id == Order.user_id)
            .where(Order.mock_test_pack_id == pack_id, Order.status == OrderStatus.PAID)
            .order_by(Order.created_at.desc())
        )
    ).all()
    from app.models.mock_test import MockReadinessAttempt

    checks, check_learners, check_avg = (
        await db.execute(
            select(
                func.count(MockReadinessAttempt.id),
                func.count(func.distinct(MockReadinessAttempt.user_id)),
                func.avg(MockReadinessAttempt.percent),
            ).where(MockReadinessAttempt.pack_id == pack_id, MockReadinessAttempt.submitted_at.is_not(None))
        )
    ).one()
    exam_titles = {e.id: e.title for e in pack.exams}
    domain_counts: dict[str, int] = {}
    for e in pack.exams:
        for q in e.questions:
            domain_counts[q.domain or "(none)"] = domain_counts.get(q.domain or "(none)", 0) + 1
    return {
        "id": pack.id,
        "certification_title": pack.certification.title,
        "certification_slug": pack.certification.slug,
        "exam_code": pack.exam_code,
        "price": pack.price,
        "currency": pack.currency,
        "sold_separately": bool(pack.sold_separately),
        "premium_enabled": bool((await get_site_features(db)).premium_enabled),
        "duration_minutes": pack.duration_minutes,
        "pass_percent": pack.pass_percent,
        "is_published": pack.is_published,
        "domains": [{**d, "questions": domain_counts.get(d.get("name"), 0)} for d in pack.domains or []],
        "exams": [
            {"id": e.id, "title": e.title, "question_count": len(e.questions), **stats([a for a in attempts if a.exam_id == e.id])}
            for e in pack.exams
        ],
        "stats": {**stats(attempts), "buyers": len({o.user_id for o, _u in orders}), "learners": len({a.user_id for a in attempts})},
        "recent_attempts": [
            {
                "id": a.id,
                "user_name": a.user.name,
                "user_email": a.user.email,
                "exam_title": exam_titles.get(a.exam_id, ""),
                "started_at": a.started_at,
                "submitted_at": a.submitted_at,
                "percent": a.percent,
                "passed": a.passed,
            }
            for a in attempts[:100]
        ],
        "buyers": [
            {
                "user_name": u.name,
                "user_email": u.email,
                "amount": o.amount,
                "via": "referral credit" if o.referral_credit else "paid",
                "date": o.created_at,
            }
            for o, u in orders[:200]
        ],
        "graded_count": len(graded),
        "readiness": {
            "checks": checks or 0,
            "learners": check_learners or 0,
            "avg_percent": round(float(check_avg)) if check_avg is not None else None,
        },
    }


@router.get("/admin/mock-exams/{exam_id}/questions")
async def admin_exam_questions(
    exam_id: UUID, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> dict:
    exam = await db.scalar(
        select(MockExam).where(MockExam.id == exam_id).options(selectinload(MockExam.questions), selectinload(MockExam.pack))
    )
    if exam is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    return {
        "exam": {"id": exam.id, "title": exam.title, "pack_id": exam.pack_id},
        "domains": [d.get("name") for d in exam.pack.domains or []],
        "questions": [
            {
                "id": q.id, "order": q.order, "type": q.type, "choose": q.choose, "domain": q.domain, "prompt": q.prompt,
                "options": q.options, "correct": q.correct, "explanation": q.explanation, "references": q.references,
            }
            for q in exam.questions
        ],
    }


@router.put("/admin/mock-questions/{question_id}")
async def admin_update_question(
    question_id: UUID,
    payload: QuestionAdmin,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    q = await db.get(MockQuestion, question_id)
    if q is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    _check_question(payload)
    q.type, q.domain, q.prompt = payload.type, payload.domain or None, payload.prompt.strip()
    q.options = [o.strip() for o in payload.options]
    q.correct = sorted(set(payload.correct))
    q.choose = len(q.correct) if payload.type == "multiple" else 1
    q.explanation = (payload.explanation or "").strip() or None
    q.references = payload.references
    await db.commit()
    invalidate(PRACTICE_SITEMAP_CACHE)
    return {"id": q.id}


@router.post("/admin/mock-exams/{exam_id}/questions", status_code=201)
async def admin_add_question(
    exam_id: UUID,
    payload: QuestionAdmin,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    exam = await db.get(MockExam, exam_id)
    if exam is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    _check_question(payload)
    last = await db.scalar(select(func.max(MockQuestion.order)).where(MockQuestion.exam_id == exam_id))
    correct = sorted(set(payload.correct))
    q = MockQuestion(
        exam_id=exam_id, order=(last or 0) + 1, type=payload.type,
        choose=len(correct) if payload.type == "multiple" else 1, domain=payload.domain or None,
        prompt=payload.prompt.strip(), options=[o.strip() for o in payload.options], correct=correct,
        explanation=(payload.explanation or "").strip() or None, references=payload.references,
    )
    db.add(q)
    await db.commit()
    invalidate(PRACTICE_SITEMAP_CACHE)
    return {"id": q.id}


@router.delete("/admin/mock-questions/{question_id}", status_code=204)
async def admin_delete_question(
    question_id: UUID, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> None:
    q = await db.get(MockQuestion, question_id)
    if q is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    await db.delete(q)
    await db.commit()
    invalidate(PRACTICE_SITEMAP_CACHE)


@router.post("/admin/mock-tests/import")
async def admin_import(
    file: UploadFile = File(...),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Upload one pack JSON (docs/mock-tests.md). Validates everything first;
    nothing is written if any question is invalid."""
    import json

    from app.services.mock_import import import_pack, validate

    raw = await file.read()
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=422, detail="The file is larger than 10 MB.")
    try:
        data = json.loads(raw)
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise HTTPException(status_code=422, detail=f"Not valid JSON: {exc}") from exc
    if not isinstance(data, dict):
        raise HTTPException(status_code=422, detail="The file must contain one pack (a JSON object).")
    name = file.filename or "upload.json"
    problems = validate(name, data)
    if problems:
        return {"ok": False, "problems": problems[:200], "log": []}
    log = await import_pack(db, name, data)
    await db.commit()
    invalidate(PRACTICE_SITEMAP_CACHE)
    return {"ok": not any(line.startswith("SKIP") for line in log), "problems": [], "log": log}
