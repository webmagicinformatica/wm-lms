"""Premium includes every course (Phase 9a, P9-02) against Postgres:

- a live pass opens a course included in Premium; "Start learning" adds a
  PREMIUM enrollment (My Learning) without owning the course;
- when the pass ends, the PREMIUM enrollment opens nothing;
- a course left out of Premium can't be started;
- buying the course turns the PREMIUM enrollment into a paid one, kept for good.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_premium_courses_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import asyncio
import os
import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def run(coro_fn):
    async def wrapper():
        from app.database import engine

        try:
            await coro_fn()
        finally:
            await engine.dispose()

    asyncio.run(wrapper())


def test_premium_enrollment_follows_the_pass():
    async def scenario():
        from sqlalchemy import delete, select

        from app.core.access import has_course_access
        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus
        from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
        from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
        from app.models.user import Role, User
        from app.services.enrollment import enroll_user, ensure_premium_enrollment

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin = User(name="Admin", email=f"admin-{tag}@example.com", role=Role.ADMIN)
            learner = User(name="Learner", email=f"learner-{tag}@example.com", role=Role.STUDENT)
            db.add_all([admin, learner])
            await db.flush()
            included = Course(
                title="Included", slug=f"included-{tag}", price=Decimal("999"), status=CourseStatus.PUBLISHED,
                instructor_id=admin.id,
            )
            excluded = Course(
                title="Excluded", slug=f"excluded-{tag}", price=Decimal("999"), status=CourseStatus.PUBLISHED,
                instructor_id=admin.id, included_in_subscription=False,
            )
            db.add_all([included, excluded])
            await db.commit()
            course_ids = [included.id, excluded.id]
            user_ids = [admin.id, learner.id]
            learner_id = learner.id
            try:
                # No pass: no access, nothing to start.
                assert not await has_course_access(db, learner, included)
                assert not await ensure_premium_enrollment(db, learner, included)

                live = Subscription(
                    user_id=learner.id, plan=SubscriptionPlan.PREMIUM, status=SubscriptionStatus.ACTIVE,
                    source=SubscriptionSource.RAZORPAY, amount=Decimal("499"),
                    current_period_end=datetime.now(UTC) + timedelta(days=30),
                )
                db.add(live)
                await db.commit()

                # Live pass: opens the included course; Start adds a PREMIUM enrollment once.
                assert await has_course_access(db, learner, included)
                assert not await has_course_access(db, learner, excluded)
                assert await ensure_premium_enrollment(db, learner, included)
                assert await ensure_premium_enrollment(db, learner, included)
                assert not await ensure_premium_enrollment(db, learner, excluded)
                rows = list(await db.scalars(select(Enrollment).where(Enrollment.user_id == learner.id)))
                assert [(r.course_id, r.source, r.status) for r in rows] == [
                    (included.id, EnrollmentSource.PREMIUM, EnrollmentStatus.ACTIVE)
                ]

                # Pass ended: the PREMIUM enrollment alone opens nothing.
                live.current_period_end = datetime.now(UTC) - timedelta(minutes=1)
                await db.commit()
                assert not await has_course_access(db, learner, included)

                # Buying the course upgrades the same row: owned for good.
                started_at = rows[0].enrolled_at
                bought = await enroll_user(db, learner.id, included.id, EnrollmentSource.PAID)
                assert bought.id == rows[0].id and bought.source == EnrollmentSource.PAID
                # The purchase date, so reports count it as a new enrollment.
                assert bought.enrolled_at > started_at
                assert await has_course_access(db, learner, included)
                # Buying again is a no-op on the owned row.
                assert (await enroll_user(db, learner.id, included.id, EnrollmentSource.PAID)).id == bought.id

                # A revoked enrollment is reactivated by a new purchase (same row).
                bought.status = EnrollmentStatus.REVOKED
                await db.commit()
                again = await enroll_user(db, learner.id, included.id, EnrollmentSource.MANUAL)
                assert again.id == bought.id and again.status == EnrollmentStatus.ACTIVE
                assert again.source == EnrollmentSource.MANUAL

                # An old (non-Premium) plan still opens included courses but is
                # never labelled Premium.
                live.plan = SubscriptionPlan.STANDARD
                live.current_period_end = datetime.now(UTC) + timedelta(days=30)
                await db.commit()
                assert await has_course_access(db, learner, excluded) is False
                other = Course(
                    title="Other", slug=f"other-{tag}", price=Decimal("999"), status=CourseStatus.PUBLISHED,
                    instructor_id=admin.id,
                )
                db.add(other)
                await db.commit()
                course_ids.append(other.id)
                assert await has_course_access(db, learner, other)
                assert not await ensure_premium_enrollment(db, learner, other)
            finally:
                await db.rollback()
                await db.execute(delete(Enrollment).where(Enrollment.course_id.in_(course_ids)))
                await db.execute(delete(Subscription).where(Subscription.user_id == learner_id))
                await db.execute(delete(Course).where(Course.id.in_(course_ids)))
                await db.execute(delete(User).where(User.id.in_(user_ids)))
                await db.commit()

    run(scenario)


def test_purchase_survives_a_concurrent_premium_row():
    """A PREMIUM row appears between enroll_user's lookup and its insert (a
    lesson view during payment verification): the purchase upgrades it."""

    async def scenario():
        from unittest.mock import patch

        from sqlalchemy import delete, select
        from sqlalchemy.ext.asyncio import AsyncSession

        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus
        from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
        from app.models.user import Role, User
        from app.services.enrollment import enroll_user

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            learner = User(name="Learner", email=f"race-{tag}@example.com", role=Role.STUDENT)
            db.add(learner)
            await db.flush()
            course = Course(
                title="Race", slug=f"race-{tag}", price=Decimal("999"), status=CourseStatus.PUBLISHED,
                instructor_id=learner.id,
            )
            db.add(course)
            await db.commit()
            learner_id, course_id = learner.id, course.id
            async with AsyncSessionLocal() as other:
                other.add(Enrollment(
                    user_id=learner_id, course_id=course_id, source=EnrollmentSource.PREMIUM,
                    status=EnrollmentStatus.ACTIVE,
                ))
                await other.commit()
            try:
                real_scalar = AsyncSession.scalar
                calls = {"n": 0}

                async def first_lookup_misses(self, *args, **kwargs):
                    calls["n"] += 1
                    if calls["n"] == 1:
                        return None  # the lookup ran before the PREMIUM row existed
                    return await real_scalar(self, *args, **kwargs)

                with patch.object(AsyncSession, "scalar", first_lookup_misses):
                    bought = await enroll_user(db, learner_id, course_id, EnrollmentSource.PAID, award_rewards=False)
                assert bought.source == EnrollmentSource.PAID and bought.status == EnrollmentStatus.ACTIVE
                rows = list(await db.scalars(select(Enrollment).where(Enrollment.user_id == learner_id)))
                assert len(rows) == 1 and rows[0].source == EnrollmentSource.PAID
            finally:
                await db.rollback()
                await db.execute(delete(Enrollment).where(Enrollment.course_id == course_id))
                await db.execute(delete(Course).where(Course.id == course_id))
                await db.execute(delete(User).where(User.id == learner_id))
                await db.commit()

    run(scenario)
