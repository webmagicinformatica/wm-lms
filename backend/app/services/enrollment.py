import logging
from uuid import UUID

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.course import Course
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.learning_path import LearningPath
from app.models.order import Order
from app.models.classroom import Classroom, ClassroomCourse
from app.models.user import User
from app.services.mailer import trigger_email
from app.services.newsletter import ensure_newsletter_subscriber

logger = logging.getLogger(__name__)

CLASSROOM_ITEMS_OPTION = selectinload(Classroom.items).selectinload(ClassroomCourse.course)


async def send_purchase_confirmation(db: AsyncSession, order: Order) -> None:
    """Fires the purchase_confirmation trigger for a PAID order (free or
    Razorpay), covering the single-course, classroom, and multi-item cart
    checkout paths -- see fulfill_order below and the free-order branches in
    api/routes/payments.py, the only three places an Order reaches PAID."""
    user = await db.get(User, order.user_id)
    if order.premium_days:
        item_title = f"Premium ({'1 year' if order.premium_days >= 365 else f'{order.premium_days} days'})"
    elif order.mock_test_pack_id is not None:
        from app.models.mock_test import MockTestPack

        pack = await db.get(MockTestPack, order.mock_test_pack_id)
        item_title = f"{pack.exam_code} mock tests" if pack else "your mock tests"
    elif order.learning_path_id is not None:
        path = await db.get(LearningPath, order.learning_path_id)
        item_title = f"{path.title} career path" if path else "your career path"
    elif order.classroom_id is not None:
        classroom = await db.get(Classroom, order.classroom_id)
        item_title = classroom.title if classroom else "your purchase"
    else:
        course = await db.get(Course, order.course_id)
        item_title = course.title if course else "your purchase"

    trigger_email(
        "purchase_confirmation",
        user.email,
        {
            "user_name": user.name,
            "item_title": item_title,
            "amount": str(order.amount),
            "currency": order.currency,
            "order_id": str(order.id),
        },
    )


async def award_rewards_after_enrollment(db: AsyncSession, user_id: UUID) -> bool:
    """Enrollment is one of the reward-awarding events (see
    app.services.rewards) -- it catches up a student whose progress
    predates a milestone definition. Best-effort: a failure here must never
    undo or fail the enrollment/payment that triggered it."""
    # Imported here: rewards -> milestone -> certificate pulls in a wide
    # import graph that payment/cart routes load this module through.
    from app.services.rewards import award_progress_rewards

    try:
        user = await db.get(User, user_id)
        if user is not None:
            await award_progress_rewards(db, user, achievements=False)
        return True
    except Exception:  # noqa: BLE001 -- best-effort side effect
        logger.exception("Awarding milestones after enrollment failed for user %s", user_id)
        await db.rollback()
        return False


async def grant_enrollment(
    db: AsyncSession,
    user_id: UUID,
    course_id: UUID,
    source: EnrollmentSource,
    order_id: UUID | None = None,
    classroom_batch_id: UUID | None = None,
) -> tuple[Enrollment, bool]:
    """The enrollment row of enroll_user below, without its commit or side
    effects, so several courses can be granted in one transaction (a career
    path). Returns (enrollment, whether it was added or upgraded)."""

    async def _current() -> Enrollment | None:
        return await db.scalar(
            select(Enrollment).where(Enrollment.user_id == user_id, Enrollment.course_id == course_id)
        )

    def _owned(row: Enrollment) -> bool:
        return row.status == EnrollmentStatus.ACTIVE and (
            row.source != EnrollmentSource.PREMIUM or source == EnrollmentSource.PREMIUM
        )

    def _upgrade(row: Enrollment) -> None:
        row.source = source
        row.status = EnrollmentStatus.ACTIVE
        row.order_id = order_id
        # The day it became theirs, so reports count the purchase as new.
        row.enrolled_at = datetime.now(timezone.utc)
        if classroom_batch_id is not None:
            row.classroom_batch_id = classroom_batch_id

    enrollment = await _current()
    if enrollment is not None and _owned(enrollment):
        return enrollment, False
    if enrollment is not None:
        _upgrade(enrollment)
    else:
        try:
            async with db.begin_nested():
                enrollment = Enrollment(
                    user_id=user_id,
                    course_id=course_id,
                    source=source,
                    order_id=order_id,
                    classroom_batch_id=classroom_batch_id,
                )
                db.add(enrollment)
        except IntegrityError:
            enrollment = await _current()
            if enrollment is None:
                raise
            if _owned(enrollment):
                return enrollment, False
            _upgrade(enrollment)
    return enrollment, True


async def enroll_user(
    db: AsyncSession,
    user_id: UUID,
    course_id: UUID,
    source: EnrollmentSource,
    order_id: UUID | None = None,
    classroom_batch_id: UUID | None = None,
    *,
    award_rewards: bool = True,
) -> Enrollment:
    """Idempotent: returns the existing owned ACTIVE enrollment if one exists.
    A PREMIUM row (a course started on Premium) or a REVOKED row is turned
    into this owned enrollment in place (same row, so progress is kept and the
    unique user+course constraint is never hit); it then gets the same side
    effects as a fresh enrollment. If a PREMIUM row is inserted concurrently
    (a lesson view during payment verification), the insert's conflict is
    caught and the row is upgraded instead, so a paid order never fails here.

    ``award_rewards=False`` skips the post-enrollment milestone sweep; callers
    enrolling into several courses at once (classrooms, carts) pass it and run
    one sweep after the loop via award_rewards_after_enrollment."""

    enrollment, changed = await grant_enrollment(
        db, user_id, course_id, source, order_id=order_id, classroom_batch_id=classroom_batch_id
    )
    if not changed:
        if order_id is not None and source != EnrollmentSource.FREE and enrollment.order_id is None:
            # Granted before, paid for now: the payment belongs to this enrolment.
            enrollment.order_id = order_id
            await db.commit()
        return enrollment
    # Enrolled students also get our email updates (new courses etc.).
    student = await db.get(User, user_id)
    if student is not None and student.email:
        await ensure_newsletter_subscriber(db, student.email)
    await db.commit()
    await db.refresh(enrollment)
    if award_rewards and not await award_rewards_after_enrollment(db, user_id):
        # The rollback expired every loaded object; reload before returning.
        await db.refresh(enrollment)

    if order_id is None:
        # Not part of a purchase (which sends purchase_confirmation instead)
        # -- an admin manually granting access, e.g. via /admin/enrollments.
        user = await db.get(User, user_id)
        course = await db.get(Course, course_id)
        trigger_email(
            "enrollment_confirmation",
            user.email,
            {"user_name": user.name, "course_title": course.title if course else ""},
        )

    return enrollment


async def enroll_user_in_classroom(
    db: AsyncSession,
    user_id: UUID,
    classroom: Classroom,
    source: EnrollmentSource,
    order_id: UUID | None = None,
    classroom_batch_id: UUID | None = None,
) -> list[Enrollment]:
    """Enrolls the user in every course bundled into the classroom -- one
    Enrollment row per course, all sharing the same order_id so revenue
    tracing (and the student's "my courses" list) works exactly like a
    direct course purchase. The milestone sweep runs once for the whole
    classroom rather than once per course."""
    enrollments = [
        await enroll_user(
            db,
            user_id,
            item.course_id,
            source,
            order_id=order_id,
            classroom_batch_id=classroom_batch_id,
            award_rewards=False,
        )
        for item in classroom.items
    ]
    if enrollments and not await award_rewards_after_enrollment(db, user_id):
        # The rollback expired every loaded object; reload before returning.
        for enrollment in enrollments:
            await db.refresh(enrollment)
    return enrollments


async def fulfill_order(db: AsyncSession, order: Order) -> None:
    """Activates access for a PAID order -- one course, or every course
    bundled into a classroom. Shared by the direct "Buy now" flow
    (payments.py) and multi-item cart checkout (cart.py) so both stay on
    one enrollment path."""
    if order.premium_days:
        from app.services.premium import grant_premium_days, premium_subscription
        from app.services.premium_notifications import on_premium_purchase

        had_pass = await premium_subscription(db, order.user_id) is not None
        sub = await grant_premium_days(db, order)
        # premium_welcome (or premium_renewed if they still had time left)
        # carries the receipt, so the generic confirmation is only the fallback.
        if await on_premium_purchase(db, order, sub, renewed=had_pass):
            return
    elif order.mock_test_pack_id is not None:
        # Nothing to enroll: a PAID order with the pack id is the access grant.
        pass
    elif order.learning_path_id is not None:
        from app.services.path_purchase import grant_path_order

        await grant_path_order(db, order)
        if not await award_rewards_after_enrollment(db, order.user_id):
            await db.refresh(order)  # the rollback expired every loaded object
    elif order.classroom_id is not None:
        classroom = await db.get(Classroom, order.classroom_id, options=(CLASSROOM_ITEMS_OPTION,))
        await enroll_user_in_classroom(
            db,
            order.user_id,
            classroom,
            EnrollmentSource.PAID,
            order_id=order.id,
            classroom_batch_id=order.classroom_batch_id,
        )
    else:
        enrollment = await enroll_user(
            db,
            order.user_id,
            order.course_id,
            EnrollmentSource.PAID,
            order_id=order.id,
        )
        if order.amount > 0 and enrollment.order_id != order.id:
            # Already theirs from another purchase, e.g. its career path paid in another tab.
            from app.services.path_purchase import nothing_new_note

            order.note = nothing_new_note(order)
            await db.commit()

    await send_purchase_confirmation(db, order)


async def ensure_premium_enrollment(db: AsyncSession, user: User, course: Course) -> bool:
    """Lists a course a subscriber opens in My Learning (Phase 9a): a PREMIUM
    enrollment, only for learners, only for courses included in Premium, only
    while a Premium pass is live, and only when they don't already have an
    enrollment row for it. It grants nothing by itself (core/access.py).
    Returns True when the learner has the course in My Learning afterwards.
    Never sends an email or awards rewards; safe to call on every progress save."""
    from sqlalchemy.dialects.postgresql import insert

    from app.models.user import Role
    from app.services.premium import has_premium

    if user.role != Role.STUDENT or not course.included_in_subscription:
        return False
    row = await db.scalar(
        select(Enrollment.status).where(Enrollment.user_id == user.id, Enrollment.course_id == course.id)
    )
    if row is not None:
        return row == EnrollmentStatus.ACTIVE
    # A live Premium pass, not an old Trial/Standard plan: those still open
    # included courses (has_course_access) but are not labelled "Premium".
    if not await has_premium(db, user):
        return False
    await db.execute(
        insert(Enrollment)
        .values(user_id=user.id, course_id=course.id, source=EnrollmentSource.PREMIUM, status=EnrollmentStatus.ACTIVE)
        .on_conflict_do_nothing(constraint="uq_enrollment_user_course")
    )
    await db.commit()
    return True
