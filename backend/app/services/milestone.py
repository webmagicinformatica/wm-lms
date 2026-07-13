from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.certificate import Certificate, CertificateStatus
from app.models.course import Section, SectionLesson
from app.models.learning_path import LearningPath, LearningPathCourse
from app.models.lesson_progress import LessonProgress
from app.models.milestone import Milestone, MilestoneAward, MilestoneAwardStatus, MilestoneTriggerType
from app.models.points_ledger import PointsLedgerSourceType
from app.models.user import User
from app.services.certificate import is_course_complete
from app.services.points_ledger import reverse_ledger_entries_for_milestone_award, write_ledger_entry


async def count_completed_courses(db: AsyncSession, user_id: UUID) -> int:
    """Lifetime count of distinct courses the user has 100% completed, using
    the same LessonProgress join shape as certificate.py's backfill to find
    which courses to check."""
    course_ids = set(
        await db.scalars(
            select(Section.course_id)
            .select_from(LessonProgress)
            .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
            .join(Section, Section.id == SectionLesson.section_id)
            .where(LessonProgress.user_id == user_id)
            .distinct()
        )
    )
    count = 0
    for course_id in course_ids:
        if await is_course_complete(db, user_id, course_id):
            count += 1
    return count


async def count_earned_certificates(db: AsyncSession, user_id: UUID) -> int:
    return (
        await db.scalar(
            select(func.count(Certificate.id)).where(
                Certificate.user_id == user_id, Certificate.status == CertificateStatus.ISSUED
            )
        )
        or 0
    )


async def is_learning_path_complete(db: AsyncSession, user_id: UUID, learning_path: LearningPath) -> bool:
    """Mirrors app.services.certificate.is_classroom_complete's shape: a
    learning path has no completion tracking of its own, so this is complete
    once every course listed in it is."""
    course_ids = list(
        await db.scalars(
            select(LearningPathCourse.course_id).where(
                LearningPathCourse.learning_path_id == learning_path.id
            )
        )
    )
    if not course_ids:
        return False
    for course_id in course_ids:
        if not await is_course_complete(db, user_id, course_id):
            return False
    return True


async def _is_eligible(db: AsyncSession, user_id: UUID, milestone: Milestone) -> bool:
    if milestone.trigger_type == MilestoneTriggerType.COURSES_COMPLETED:
        if milestone.threshold is None:
            return False
        return await count_completed_courses(db, user_id) >= milestone.threshold
    if milestone.trigger_type == MilestoneTriggerType.CERTIFICATES_EARNED:
        if milestone.threshold is None:
            return False
        return await count_earned_certificates(db, user_id) >= milestone.threshold
    if milestone.trigger_type == MilestoneTriggerType.LEARNING_PATH_COMPLETED:
        if milestone.learning_path_id is not None:
            learning_path = await db.get(LearningPath, milestone.learning_path_id)
            return learning_path is not None and await is_learning_path_complete(
                db, user_id, learning_path
            )
        # Null learning_path_id means "any path" -- check them all.
        learning_paths = list(await db.scalars(select(LearningPath)))
        for learning_path in learning_paths:
            if await is_learning_path_complete(db, user_id, learning_path):
                return True
        return False
    return False


async def _existing_milestone_award(
    db: AsyncSession, user_id: UUID, milestone_id: UUID
) -> MilestoneAward | None:
    return await db.scalar(
        select(MilestoneAward).where(
            MilestoneAward.user_id == user_id, MilestoneAward.milestone_id == milestone_id
        )
    )


async def award_milestone_if_eligible(
    db: AsyncSession, user: User, milestone: Milestone
) -> MilestoneAward | None:
    """No-op if the user already has an award row for this milestone --
    issued or revoked -- so a manual revoke isn't immediately undone by this
    lazily re-running (same rationale as Certificate's docstring)."""
    if await _existing_milestone_award(db, user.id, milestone.id) is not None:
        return None
    if not await _is_eligible(db, user.id, milestone):
        return None
    award = MilestoneAward(user_id=user.id, milestone_id=milestone.id, points_awarded=milestone.points)
    db.add(award)
    await db.flush()
    await write_ledger_entry(
        db,
        user.id,
        points=milestone.points,
        source_type=PointsLedgerSourceType.MILESTONE,
        milestone_award_id=award.id,
    )
    await db.commit()
    await db.refresh(award, attribute_names=["milestone"])
    return award


async def check_and_award_milestones(db: AsyncSession, user: User) -> list[MilestoneAward]:
    """Evaluates every milestone definition against the user's current
    progress. Milestone checks are cheap global aggregates (not scoped to a
    single course like certificate issuance), so this one function serves
    both the post-lesson-completion hook and the student-page backfill --
    unlike certificates there's no narrower-scoped hook to broaden from."""
    milestones = list(await db.scalars(select(Milestone)))
    awarded: list[MilestoneAward] = []
    for milestone in milestones:
        award = await award_milestone_if_eligible(db, user, milestone)
        if award is not None:
            awarded.append(award)
    return awarded


async def admin_award_milestone(db: AsyncSession, user: User, milestone: Milestone) -> MilestoneAward:
    """Admin override: awards immediately regardless of eligibility.
    Reinstates a previously revoked award instead of erroring on the unique
    (user, milestone) constraint, mirroring admin_issue_certificate. Only
    writes a new ledger entry when the award is newly created or actually
    reinstated from REVOKED, so re-awarding an already-AWARDED row is a
    harmless no-op rather than double-counting points."""
    existing = await _existing_milestone_award(db, user.id, milestone.id)
    if existing is not None:
        if existing.status != MilestoneAwardStatus.AWARDED:
            existing.status = MilestoneAwardStatus.AWARDED
            existing.points_awarded = milestone.points
            await write_ledger_entry(
                db,
                user.id,
                points=milestone.points,
                source_type=PointsLedgerSourceType.MILESTONE,
                milestone_award_id=existing.id,
            )
            await db.commit()
            await db.refresh(existing)
        return existing

    award = MilestoneAward(user_id=user.id, milestone_id=milestone.id, points_awarded=milestone.points)
    db.add(award)
    await db.flush()
    await write_ledger_entry(
        db,
        user.id,
        points=milestone.points,
        source_type=PointsLedgerSourceType.MILESTONE,
        milestone_award_id=award.id,
    )
    await db.commit()
    await db.refresh(award)
    return award


async def admin_revoke_milestone_award(db: AsyncSession, award: MilestoneAward) -> MilestoneAward:
    if award.status != MilestoneAwardStatus.REVOKED:
        award.status = MilestoneAwardStatus.REVOKED
        await reverse_ledger_entries_for_milestone_award(db, award)
        await db.commit()
        await db.refresh(award)
    return award
