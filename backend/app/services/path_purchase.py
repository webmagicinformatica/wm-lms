"""Buying a whole career path in one payment (CP-01, BLUEPRINT v108).

A path purchase is one Order with `learning_path_id`, settled like any other
one-time order (services/payment_settlement). Its OrderCourse rows, written
when checkout starts, say which courses it gives and how much of the payment
each one stands for, so later edits to the path never change a purchase.

What the learner really paid for the path's courses comes off the price. Only
paid orders count, and only while the course they gave is still owned: courses
from Premium, ₹0 enrolments or a grant take nothing off. OrderCredit rows say
which orders a discount came from, so undoing one of them can be followed up. The full amount of an earlier order
for the same path counts too, so a buyer adds courses put on the path later
for nothing while its price is unchanged.
"""

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from decimal import ROUND_DOWN, Decimal
from uuid import UUID, uuid4

from sqlalchemy import and_, delete, exists, func, or_, select, true, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import owned_enrollment_clauses
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind
from app.models.order import Order, OrderCourse, OrderCredit, OrderStatus
from app.models.track_enrollment import TrackEnrollment
from app.models.user import User

CURRENCY = "INR"
ZERO = Decimal("0.00")
PAISA = Decimal("0.01")
# Razorpay doesn't take less than ₹1; a remainder under that is waived.
MIN_CHARGE = Decimal("1.00")
SOLD_STATUSES = (CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)


@dataclass
class PathOffer:
    """What buying the path means for one learner (or a visitor) right now.
    state: "buy" (pay `payable`), "claim" (nothing left to pay, courses still
    to add) or "owned" (every open course is theirs already)."""

    state: str
    price: Decimal
    credit: Decimal
    payable: Decimal
    courses: list[Course]  # the path's open and coming-soon courses, in order
    owned_ids: set[UUID]
    sources: list[tuple[UUID, Decimal]] = field(default_factory=list)  # the orders `credit` came from
    currency: str = CURRENCY

    @property
    def open_courses(self) -> list[Course]:
        return [c for c in self.courses if c.status == CourseStatus.PUBLISHED]

    @property
    def courses_total(self) -> Decimal:
        """The open courses bought one at a time."""
        return sum((c.price for c in self.open_courses), ZERO)

    @property
    def remaining_total(self) -> Decimal:
        """The open courses this learner doesn't own, bought one at a time."""
        return sum((c.price for c in self.open_courses if c.id not in self.owned_ids), ZERO)


def split_amount(amount: Decimal, weights: list[Decimal]) -> list[Decimal]:
    """`amount` in shares proportional to `weights` (equal when all are 0), to
    the paisa; the last share takes the rounding so they add up exactly."""
    if not weights:
        return []
    total = sum(weights, ZERO)
    if total == 0:
        weights, total = [Decimal(1)] * len(weights), Decimal(len(weights))
    shares = [(amount * w / total).quantize(PAISA, rounding=ROUND_DOWN) for w in weights]
    shares[-1] += amount - sum(shares, ZERO)
    return shares


async def credit_sources(
    db: AsyncSession, user_id: UUID, course_ids: set[UUID], path_id: UUID, exclude: UUID | None = None
) -> list[tuple[UUID, Decimal]]:
    """(order, amount) for everything the learner really paid towards these
    courses, oldest first. An order counts only while the enrolment it gave is
    still active, so a refunded purchase never counts again after a second one.
    Earlier orders for the same path count in full (see the module docstring)."""
    owned = (Enrollment.user_id == user_id, *owned_enrollment_clauses())
    paid = (
        Order.user_id == user_id,
        Order.status == OrderStatus.PAID,
        Order.currency == CURRENCY,
        Order.id != exclude if exclude is not None else true(),
    )
    singles = (
        await db.execute(
            select(Order.id, Order.paid_at, Order.amount)
            .where(
                *paid,
                Order.course_id.is_not(None),
                Order.amount > 0,
                exists().where(Enrollment.order_id == Order.id, Enrollment.course_id.in_(course_ids), *owned),
            )
        )
    ).all()
    shares = (
        await db.execute(
            select(Order.id, Order.paid_at, func.sum(OrderCourse.amount))
            .join(OrderCourse, OrderCourse.order_id == Order.id)
            .join(Enrollment, Enrollment.course_id == OrderCourse.course_id)
            .where(
                *paid,
                *owned,
                OrderCourse.amount > 0,
                or_(
                    Order.learning_path_id == path_id,
                    and_(OrderCourse.course_id.in_(course_ids), Enrollment.order_id == Order.id),
                ),
            )
            .group_by(Order.id, Order.paid_at)
        )
    ).all()
    oldest = datetime.min.replace(tzinfo=timezone.utc)
    rows = sorted([*singles, *shares], key=lambda r: (r[1] or oldest, r[0]))
    return [(order_id, amount) for order_id, _, amount in rows]


async def owned_course_ids(db: AsyncSession, user_id: UUID, course_ids: set[UUID]) -> set[UUID]:
    if not course_ids:
        return set()
    return set(
        await db.scalars(
            select(Enrollment.course_id).where(
                Enrollment.user_id == user_id, Enrollment.course_id.in_(course_ids), *owned_enrollment_clauses()
            )
        )
    )


async def path_offer(db: AsyncSession, path: LearningPath, user: User | None) -> PathOffer | None:
    """None when the path isn't sold as a whole: no price, not a career track,
    no open course, or "All courses free" is on."""
    from app.services.site_features import get_site_features

    if path.price is None or path.price <= 0 or path.kind != LearningPathKind.CAREER_TRACK:
        return None
    if (await get_site_features(db)).all_courses_free:
        return None
    courses = list(
        await db.scalars(
            select(Course)
            .join(LearningPathCourse, LearningPathCourse.course_id == Course.id)
            .where(LearningPathCourse.learning_path_id == path.id, Course.status.in_(SOLD_STATUSES))
            .order_by(LearningPathCourse.order, LearningPathCourse.id)
        )
    )
    courses = list({c.id: c for c in courses}.values())  # a course listed twice counts once
    if not any(c.status == CourseStatus.PUBLISHED for c in courses) or any(c.currency != CURRENCY for c in courses):
        return None

    ids = {c.id for c in courses}
    owned: set[UUID] = set()
    sources: list[tuple[UUID, Decimal]] = []
    if user is not None:
        owned = await owned_course_ids(db, user.id, ids)
        left = path.price
        for order_id, amount in await credit_sources(db, user.id, ids, path.id):
            used = min(amount, left)
            if used > 0:
                sources.append((order_id, used))
                left -= used
    credit = sum((amount for _, amount in sources), ZERO)
    payable = path.price - credit
    if payable < MIN_CHARGE:
        credit, payable = path.price, ZERO

    missing = ids - owned
    missing_open = any(c.id in missing for c in courses if c.status == CourseStatus.PUBLISHED)
    if not missing or (payable > 0 and not missing_open):
        # Nobody pays for a path when only courses that aren't open yet are left.
        state = "owned"
    else:
        state = "buy" if payable > 0 else "claim"
    return PathOffer(state, path.price, credit, payable, courses, owned, sources)


def order_lines(offer: PathOffer) -> list[OrderCourse]:
    """One line per course of the path. The payment is split by list price over
    the open courses the learner doesn't own; the others carry ₹0."""
    paying = [c for c in offer.open_courses if c.id not in offer.owned_ids]
    shares = dict(zip([c.id for c in paying], split_amount(offer.payable, [c.price for c in paying])))
    return [
        OrderCourse(course_id=c.id, position=i, amount=shares.get(c.id, ZERO)) for i, c in enumerate(offer.courses)
    ]


def add_order_details(db: AsyncSession, order: Order, offer: PathOffer) -> None:
    """Writes down what the order gives and where its discount came from."""
    for line in order_lines(offer):
        line.order_id = order.id
        db.add(line)
    for source_id, amount in offer.sources:
        db.add(OrderCredit(order_id=order.id, source_order_id=source_id, amount=amount))


async def lock_path_orders(db: AsyncSession, user_id: UUID) -> None:
    """One path checkout, settlement or undo at a time per learner, until the
    transaction ends."""
    await db.execute(select(func.pg_advisory_xact_lock(func.hashtext(f"path-order:{user_id}"))))


async def reusable_order(db: AsyncSession, user_id: UUID, path_id: UUID, offer: PathOffer) -> Order | None:
    """The learner's open checkout for this very offer, under a day old, so a
    second tab or a retry after a failed payment can't be charged twice
    (Razorpay takes one payment per order)."""
    order = await db.scalar(
        select(Order)
        .where(
            Order.user_id == user_id,
            Order.learning_path_id == path_id,
            Order.status.in_((OrderStatus.CREATED, OrderStatus.FAILED)),
            Order.amount == offer.payable,
            Order.created_at > datetime.now(timezone.utc) - timedelta(hours=24),
        )
        .order_by(Order.created_at.desc())
        .limit(1)
    )
    if order is None:
        return None
    lines = {
        cid: amount
        for cid, amount in (
            await db.execute(
                select(OrderCourse.course_id, OrderCourse.amount).where(OrderCourse.order_id == order.id)
            )
        ).all()
    }
    credits = dict(
        (
            await db.execute(
                select(OrderCredit.source_order_id, OrderCredit.amount).where(OrderCredit.order_id == order.id)
            )
        ).all()
    )
    same = lines == {line.course_id: line.amount for line in order_lines(offer)} and credits == dict(offer.sources)
    return order if same else None


def nothing_new_note(order: Order) -> str:
    return (
        "Gave nothing new: the learner already owned everything in it, probably from paying twice. "
        f"Refund ₹{order.amount} in Razorpay, then undo this purchase."
    )


async def _due_now(db: AsyncSession, order: Order) -> tuple[Decimal, list[tuple[UUID, Decimal]]]:
    """What a path order should have cost, at the path price of its checkout,
    given the other payments that stand now; and where that discount comes from."""
    course_ids = set(await db.scalars(select(OrderCourse.course_id).where(OrderCourse.order_id == order.id)))
    then = await db.scalar(
        select(func.coalesce(func.sum(OrderCredit.amount), 0)).where(OrderCredit.order_id == order.id)
    )
    due, used = order.amount + then, []
    for source_id, amount in await credit_sources(
        db, order.user_id, course_ids, order.learning_path_id, exclude=order.id
    ):
        if min(amount, due) > 0:
            used.append((source_id, min(amount, due)))
            due -= min(amount, due)
    return due, used


async def _settlement_note(db: AsyncSession, order: Order) -> str | None:
    """Compares a just-paid order with what the learner would owe now: they may
    have bought a course, or had one refunded, while the payment window was
    open. They always get their courses; an admin settles any difference."""
    if order.amount <= 0:
        return None
    lines = (
        await db.execute(
            select(OrderCourse.course_id, OrderCourse.amount).where(OrderCourse.order_id == order.id)
        )
    ).all()
    given = {cid for cid, _ in lines}
    if given <= await owned_course_ids(db, order.user_id, given):
        return nothing_new_note(order)
    due, _ = await _due_now(db, order)
    if due < order.amount:
        return (
            f"Paid ₹{order.amount - due} too much: the learner bought courses of this path while this payment was "
            f"open. Refund ₹{order.amount - due} in Razorpay and keep the purchase."
        )
    if due > order.amount:
        return f"Paid ₹{due - order.amount} too little: an earlier purchase was undone while this payment was open."
    return None


async def grant_path_order(db: AsyncSession, order: Order) -> None:
    """Enrols the buyer in every course of a path order and starts the track,
    in one commit together with the order's PAID mark (settle_order): all of
    the courses or none. Coming-soon courses are included; they open by
    themselves when they are published."""
    from app.services.enrollment import grant_enrollment
    from app.services.newsletter import ensure_newsletter_subscriber

    await lock_path_orders(db, order.user_id)
    order.note = await _settlement_note(db, order)
    course_ids = list(
        await db.scalars(
            select(OrderCourse.course_id).where(OrderCourse.order_id == order.id).order_by(OrderCourse.position)
        )
    )
    now = datetime.now(timezone.utc)
    for i, course_id in enumerate(course_ids):
        enrollment, changed = await grant_enrollment(
            db, order.user_id, course_id, EnrollmentSource.PAID, order_id=order.id
        )
        if changed:
            # Course 1 is the newest, so "continue" and reminders start there.
            enrollment.enrolled_at = now - timedelta(seconds=i)
    await db.execute(
        pg_insert(TrackEnrollment)
        .values(id=uuid4(), user_id=order.user_id, kind="learning_path", track_id=order.learning_path_id)
        .on_conflict_do_nothing(constraint="uq_track_enrollment")
    )
    student = await db.get(User, order.user_id)
    if student is not None and student.email:
        await ensure_newsletter_subscriber(db, student.email)
    await db.commit()


async def _cancel_and_take_back(db: AsyncSession, order: Order, premium: bool) -> set[UUID] | None:
    """Cancels one PAID order and takes back the courses it gave; returns the
    enrolments it touched, or None if the order wasn't PAID. A course stays
    when another standing order covers it (it moves to that order) or a live
    Premium pass opens it (it becomes a Premium course)."""
    won = await db.scalar(
        update(Order)
        .where(Order.id == order.id, Order.status == OrderStatus.PAID)
        .values(status=OrderStatus.CANCELLED, note=None)
        .returning(Order.id)
    )
    if won is None:
        return None
    rows = (
        await db.execute(
            select(Enrollment, Course.included_in_subscription)
            .join(Course, Course.id == Enrollment.course_id)
            .where(Enrollment.order_id == order.id, Enrollment.status == EnrollmentStatus.ACTIVE)
        )
    ).all()
    for enrollment, in_premium in rows:
        gives_it = exists().where(OrderCourse.order_id == Order.id, OrderCourse.course_id == enrollment.course_id)
        # Only orders paid after this one: the course wasn't theirs when this
        # one gave it, so an older order for it was refunded before.
        other = await db.scalar(
            select(Order.id)
            .where(
                Order.user_id == order.user_id,
                Order.status == OrderStatus.PAID,
                Order.paid_at > order.paid_at,
                or_(Order.course_id == enrollment.course_id, gives_it),
            )
            .order_by(Order.paid_at)
            .limit(1)
        )
        if other is not None:
            enrollment.order_id = other
        elif premium and in_premium:
            enrollment.source, enrollment.order_id = EnrollmentSource.PREMIUM, None
        else:
            enrollment.status = EnrollmentStatus.REVOKED
    await db.flush()
    return {enrollment.id for enrollment, _ in rows}


async def undo_order(db: AsyncSession, order: Order) -> dict[str, int]:
    """After a refund in Razorpay of a single course or a career path: the order
    becomes CANCELLED (out of revenue, no credit) and the courses it gave are
    taken back. Progress is kept.

    Path orders whose discount came from it are worked out again with the
    payments that are left. If they no longer add up, one that cost nothing is
    undone too (the learner can add those courses again at the right price) and
    one that was partly paid stays, with a note for the admin."""
    from app.services.premium import has_premium

    await lock_path_orders(db, order.user_id)
    await db.refresh(order)
    buyer = await db.get(User, order.user_id)
    premium = buyer is not None and await has_premium(db, buyer)
    touched = await _cancel_and_take_back(db, order, premium)
    if touched is None:
        return {"removed": 0, "kept": 0, "also_undone": 0, "flagged": 0}

    dependents = (
        await db.scalars(
            select(Order)
            .join(OrderCredit, OrderCredit.order_id == Order.id)
            .where(OrderCredit.source_order_id == order.id, Order.status == OrderStatus.PAID)
            .order_by(Order.paid_at)
        )
    ).all()
    also_undone = flagged = 0
    for dependent in dependents:
        due, sources = await _due_now(db, dependent)
        short = due - dependent.amount
        if short >= MIN_CHARGE and dependent.amount <= 0:
            touched |= await _cancel_and_take_back(db, dependent, premium) or set()
            also_undone += 1
            continue
        if short >= MIN_CHARGE:
            text = f"₹{short} of its discount came from order #{str(order.id)[:8].upper()}, which was undone."
            dependent.note = f"{dependent.note} {text}" if dependent.note else text
            flagged += 1
            continue
        # Other payments cover it: its discount comes from those now.
        await db.execute(delete(OrderCredit).where(OrderCredit.order_id == dependent.id))
        db.add_all(OrderCredit(order_id=dependent.id, source_order_id=sid, amount=a) for sid, a in sources)
        await db.flush()
    removed = (
        await db.scalar(
            select(func.count(Enrollment.id)).where(
                Enrollment.id.in_(touched), Enrollment.status == EnrollmentStatus.REVOKED
            )
        )
        or 0
    )
    await db.commit()
    return {"removed": removed, "kept": len(touched) - removed, "also_undone": also_undone, "flagged": flagged}
