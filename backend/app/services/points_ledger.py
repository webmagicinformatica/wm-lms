from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.achievement import AchievementAward
from app.models.milestone import MilestoneAward
from app.models.points_ledger import PointsLedgerEntry, PointsLedgerSourceType


async def write_ledger_entry(
    db: AsyncSession,
    user_id: UUID,
    *,
    points: int,
    source_type: PointsLedgerSourceType,
    milestone_award_id: UUID | None = None,
    achievement_award_id: UUID | None = None,
) -> PointsLedgerEntry:
    """Adds one signed points row. Does not commit -- callers write this as
    part of the same transaction as the award row it belongs to."""
    entry = PointsLedgerEntry(
        user_id=user_id,
        points=points,
        source_type=source_type,
        milestone_award_id=milestone_award_id,
        achievement_award_id=achievement_award_id,
    )
    db.add(entry)
    return entry


async def reverse_ledger_entries_for_milestone_award(db: AsyncSession, award: MilestoneAward) -> None:
    """Writes a negative compensating entry equal to the award's snapshotted
    points, rather than deleting/mutating the original earn-time row -- see
    PointsLedgerEntry's docstring for why the ledger stays append-only."""
    await write_ledger_entry(
        db,
        award.user_id,
        points=-award.points_awarded,
        source_type=PointsLedgerSourceType.MILESTONE,
        milestone_award_id=award.id,
    )


async def reverse_ledger_entries_for_achievement_award(db: AsyncSession, award: AchievementAward) -> None:
    await write_ledger_entry(
        db,
        award.user_id,
        points=-award.points_awarded,
        source_type=PointsLedgerSourceType.ACHIEVEMENT,
        achievement_award_id=award.id,
    )
