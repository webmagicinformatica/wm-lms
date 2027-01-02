"""Buying a whole career path in one payment (CP-01, BLUEPRINT v108).

A path purchase is one Order with `learning_path_id`, settled like any other
one-time order (services/payment_settlement). Its OrderCourse rows, written
when checkout starts, say which courses it gives and how much of the payment
each one stands for, so later edits to the path never change a purchase.

What the learner really paid for the path's courses comes off the price. Only
paid orders count, and only for courses they still own: courses from Premium,
₹0 enrolments or a grant take nothing off. The full amount of an earlier order
for the same path counts too, so a buyer adds courses put on the path later
for nothing while its price is unchanged.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import ROUND_DOWN, Decimal
from uuid import UUID, uuid4

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import owned_enrollment_clauses
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind
from app.models.order import Order, OrderCourse, OrderStatus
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


async def paid_for_courses(db: AsyncSession, user_id: UUID, course_ids: set[UUID], path_id: UUID) -> Decimal:
    """What the learner paid, in PAID orders, for these courses."""
    singles = (
        await db.execute(
            select(Order.course_id, Order.amount).where(
                Order.user_id == user_id,
                Order.status == OrderStatus.PAID,
                Order.currency == CURRENCY,
                Order.course_id.in_(course_ids),
            )
        )
    ).all()
    shares = (
        await db.execute(
            select(OrderCourse.course_id, OrderCourse.amount, Order.learning_path_id)
            .join(Order, Order.id == OrderCourse.order_id)
            .where(Order.user_id == user_id, Order.status == OrderStatus.PAID, Order.currency == CURRENCY)
        )
    ).all()
    rows = [(cid, amount) for cid, amount in singles]
    rows += [(cid, amount) for cid, amount, pid in shares if cid in course_ids or pid == path_id]
    owned = await owned_course_ids(db, user_id, {cid for cid, _ in rows})
    return sum((amount for cid, amount in rows if cid in owned), ZERO)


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
    paid = ZERO
    if user is not None:
        owned = await owned_course_ids(db, user.id, ids)
        paid = await paid_for_courses(db, user.id, ids, path.id)
    credit = min(paid, path.price)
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
    return PathOffer(state, path.price, credit, payable, courses, owned)


def order_lines(offer: PathOffer) -> list[OrderCourse]:
    """One line per course of the path. The payment is split by list price over
    the open courses the learner doesn't own; the others carry ₹0."""
    paying = [c for c in offer.open_courses if c.id not in offer.owned_ids]
    shares = dict(zip([c.id for c in paying], split_amount(offer.payable, [c.price for c in paying])))
    return [
        OrderCourse(course_id=c.id, position=i, amount=shares.get(c.id, ZERO)) for i, c in enumerate(offer.courses)
    ]


async def reusable_order(db: AsyncSession, user_id: UUID, path_id: UUID, offer: PathOffer) -> Order | None:
    """The learner's open checkout for this very offer, under 30 minutes old,
    so a second tab or a retry can't be charged twice."""
    order = await db.scalar(
        select(Order)
        .where(
            Order.user_id == user_id,
            Order.learning_path_id == path_id,
            Order.status == OrderStatus.CREATED,
            Order.amount == offer.payable,
            Order.created_at > datetime.now(timezone.utc) - timedelta(minutes=30),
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
    return order if lines == {line.course_id: line.amount for line in order_lines(offer)} else None


async def grant_path_order(db: AsyncSession, order: Order) -> None:
    """Enrols the buyer in every course of a path order and starts the track,
    in one commit together with the order's PAID mark (settle_order): all of
    the courses or none. Coming-soon courses are included; they open by
    themselves when they are published."""
    from app.services.enrollment import grant_enrollment
    from app.services.newsletter import ensure_newsletter_subscriber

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


async def cancel_path_order(db: AsyncSession, order: Order) -> dict[str, int]:
    """After a refund in Razorpay: the order becomes CANCELLED (out of revenue,
    no credit) and the courses it gave are taken back, except a course another
    PAID order covers (it moves to that order) or a live Premium pass opens (it
    goes back to being a Premium course). Progress is kept."""
    from app.services.premium import has_premium

    won = await db.scalar(
        update(Order)
        .where(Order.id == order.id, Order.status == OrderStatus.PAID)
        .values(status=OrderStatus.CANCELLED)
        .returning(Order.id)
    )
    if won is None:
        return {"removed": 0, "kept": 0}
    buyer = await db.get(User, order.user_id)
    premium = buyer is not None and await has_premium(db, buyer)
    rows = (
        await db.execute(
            select(Enrollment, Course.included_in_subscription)
            .join(Course, Course.id == Enrollment.course_id)
            .where(Enrollment.order_id == order.id, Enrollment.status == EnrollmentStatus.ACTIVE)
        )
    ).all()
    removed = kept = 0
    for enrollment, in_premium in rows:
        other = await db.scalar(
            select(Order.id)
            .outerjoin(OrderCourse, OrderCourse.order_id == Order.id)
            .where(
                Order.user_id == order.user_id,
                Order.status == OrderStatus.PAID,
                (Order.course_id == enrollment.course_id) | (OrderCourse.course_id == enrollment.course_id),
            )
            .limit(1)
        )
        if other is not None:
            enrollment.order_id = other
            kept += 1
        elif premium and in_premium:
            enrollment.source, enrollment.order_id = EnrollmentSource.PREMIUM, None
            kept += 1
        else:
            enrollment.status = EnrollmentStatus.REVOKED
            removed += 1
    await db.commit()
    return {"removed": removed, "kept": kept}
