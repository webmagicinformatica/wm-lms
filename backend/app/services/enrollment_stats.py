"""How many students are enrolled -- shown on course, learning path and
certification pages. Counts ACTIVE enrollments only (revoked ones excluded).
For a learning path or certification it's the number of distinct students
enrolled in any of its courses, so someone taking three of them counts once."""

from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.certification import CertificationCourse
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.learning_path import LearningPathCourse


async def course_enrollment_counts(db: AsyncSession, course_ids: list[UUID]) -> dict[UUID, int]:
    if not course_ids:
        return {}
    rows = await db.execute(
        select(Enrollment.course_id, func.count(Enrollment.id))
        .where(Enrollment.course_id.in_(course_ids), Enrollment.status == EnrollmentStatus.ACTIVE)
        .group_by(Enrollment.course_id)
    )
    return dict(rows.all())


async def learning_path_learner_counts(db: AsyncSession, path_ids: list[UUID]) -> dict[UUID, int]:
    if not path_ids:
        return {}
    rows = await db.execute(
        select(LearningPathCourse.learning_path_id, func.count(func.distinct(Enrollment.user_id)))
        .join(Enrollment, Enrollment.course_id == LearningPathCourse.course_id)
        .where(LearningPathCourse.learning_path_id.in_(path_ids), Enrollment.status == EnrollmentStatus.ACTIVE)
        .group_by(LearningPathCourse.learning_path_id)
    )
    return dict(rows.all())


async def certification_learner_counts(db: AsyncSession, certification_ids: list[UUID]) -> dict[UUID, int]:
    if not certification_ids:
        return {}
    rows = await db.execute(
        select(CertificationCourse.certification_id, func.count(func.distinct(Enrollment.user_id)))
        .join(Enrollment, Enrollment.course_id == CertificationCourse.course_id)
        .where(
            CertificationCourse.certification_id.in_(certification_ids),
            Enrollment.status == EnrollmentStatus.ACTIVE,
        )
        .group_by(CertificationCourse.certification_id)
    )
    return dict(rows.all())
