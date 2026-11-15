from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.achievement import (
    Achievement,
    AchievementAward,
    AchievementAwardStatus,
    AchievementTriggerType,
)
from app.models.points_ledger import PointsLedgerSourceType
from app.models.quiz_attempt import QuizAttempt
from app.models.user import User
from app.services.points_ledger import reverse_ledger_entries_for_achievement_award, write_ledger_entry


async def has_perfect_quiz_score(db: AsyncSession, user_id: UUID, quiz_id: UUID | None) -> bool:
    """True if the user has a non-practice attempt with a perfect score,
    optionally scoped to one quiz. Practice runs don't represent the
    student's graded record (see QuizAttempt's docstring), so they're
    excluded here the same way certificate/progress calcs exclude them."""
    query = select(QuizAttempt.id).where(
        QuizAttempt.user_id == user_id,
        QuizAttempt.is_practice.is_(False),
        QuizAttempt.total > 0,
        QuizAttempt.score == QuizAttempt.total,
    )
    if quiz_id is not None:
        query = query.where(QuizAttempt.quiz_id == quiz_id)
    return await db.scalar(query.limit(1)) is not None


async def count_quizzes_passed(db: AsyncSession, user_id: UUID) -> int:
    return (
        await db.scalar(
            select(func.count(func.distinct(QuizAttempt.quiz_id))).where(
                QuizAttempt.user_id == user_id,
                QuizAttempt.is_practice.is_(False),
                QuizAttempt.passed.is_(True),
            )
        )
        or 0
    )


async def _is_eligible(db: AsyncSession, user_id: UUID, achievement: Achievement) -> bool:
    if achievement.trigger_type == AchievementTriggerType.QUIZ_PERFECT_SCORE:
        return await has_perfect_quiz_score(db, user_id, achievement.quiz_id)
    if achievement.trigger_type == AchievementTriggerType.QUIZZES_PASSED_COUNT:
        if achievement.threshold is None:
            return False
        return await count_quizzes_passed(db, user_id) >= achievement.threshold
    # ADMIN_MANUAL is never auto-awarded -- only admin_award_achievement grants it.
    return False


async def _existing_achievement_award(
    db: AsyncSession, user_id: UUID, achievement_id: UUID
) -> AchievementAward | None:
    return await db.scalar(
        select(AchievementAward).where(
            AchievementAward.user_id == user_id, AchievementAward.achievement_id == achievement_id
        )
    )


async def _insert_award_if_absent(db: AsyncSession, user_id: UUID, achievement: Achievement) -> UUID | None:
    """INSERT ... ON CONFLICT DO NOTHING on the (user, achievement) unique
    constraint -- see app.services.milestone._insert_award_if_absent."""
    stmt = (
        pg_insert(AchievementAward)
        .values(user_id=user_id, achievement_id=achievement.id, points_awarded=achievement.points)
        .on_conflict_do_nothing(constraint="uq_achievement_award_user_achievement")
        .returning(AchievementAward.id)
    )
    return (await db.execute(stmt)).scalar_one_or_none()


async def award_achievement_if_eligible(
    db: AsyncSession, user: User, achievement: Achievement
) -> AchievementAward | None:
    if await _existing_achievement_award(db, user.id, achievement.id) is not None:
        return None
    if not await _is_eligible(db, user.id, achievement):
        return None
    award_id = await _insert_award_if_absent(db, user.id, achievement)
    if award_id is None:
        # Nothing was written (a concurrent request awarded it first), so
        # there's nothing to roll back.
        return None
    await write_ledger_entry(
        db,
        user.id,
        points=achievement.points,
        source_type=PointsLedgerSourceType.ACHIEVEMENT,
        achievement_award_id=award_id,
    )
    await db.commit()
    return await db.scalar(
        select(AchievementAward)
        .where(AchievementAward.id == award_id)
        .options(selectinload(AchievementAward.achievement))
    )


async def check_and_award_achievements(db: AsyncSession, user: User) -> list[AchievementAward]:
    achievements = list(await db.scalars(select(Achievement)))
    awarded: list[AchievementAward] = []
    for achievement in achievements:
        award = await award_achievement_if_eligible(db, user, achievement)
        if award is not None:
            awarded.append(award)
    return awarded


async def admin_award_achievement(db: AsyncSession, user: User, achievement: Achievement) -> AchievementAward:
    """Admin override -- see admin_award_milestone's docstring, same
    reinstate-if-revoked-else-create shape. This is also the only path that
    ever grants an ADMIN_MANUAL achievement, since _is_eligible always
    returns False for that trigger type."""
    existing = await _existing_achievement_award(db, user.id, achievement.id)
    if existing is not None:
        if existing.status != AchievementAwardStatus.AWARDED:
            existing.status = AchievementAwardStatus.AWARDED
            existing.points_awarded = achievement.points
            await write_ledger_entry(
                db,
                user.id,
                points=achievement.points,
                source_type=PointsLedgerSourceType.ACHIEVEMENT,
                achievement_award_id=existing.id,
            )
            await db.commit()
            await db.refresh(existing)
        return existing

    award_id = await _insert_award_if_absent(db, user.id, achievement)
    if award_id is None:
        return await _existing_achievement_award(db, user.id, achievement.id)
    await write_ledger_entry(
        db,
        user.id,
        points=achievement.points,
        source_type=PointsLedgerSourceType.ACHIEVEMENT,
        achievement_award_id=award_id,
    )
    await db.commit()
    return await db.get(AchievementAward, award_id)


async def admin_revoke_achievement_award(db: AsyncSession, award: AchievementAward) -> AchievementAward:
    if award.status != AchievementAwardStatus.REVOKED:
        award.status = AchievementAwardStatus.REVOKED
        await reverse_ledger_entries_for_achievement_award(db, award)
        await db.commit()
        await db.refresh(award)
    return award
