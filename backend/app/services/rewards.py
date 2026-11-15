"""Single entry point for auto-awarding milestones and achievements.

Awards are granted by the events that can change a student's eligibility --
completing a lesson, submitting a graded quiz, being issued a certificate,
enrolling in a course -- never by viewing a page. The student GET endpoints
(/api/student/milestones, /api/student/achievements) only read what's
already been awarded.

Both underlying award functions are idempotent (INSERT ... ON CONFLICT DO
NOTHING on the per-user unique constraint), so calling this more than once
for the same event, or from two concurrent requests, never double-awards.
"""

from dataclasses import dataclass, field

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.achievement import AchievementAward
from app.models.milestone import MilestoneAward
from app.models.user import User
from app.services.achievement import check_and_award_achievements
from app.services.milestone import check_and_award_milestones


@dataclass
class AwardedRewards:
    milestones: list[MilestoneAward] = field(default_factory=list)
    achievements: list[AchievementAward] = field(default_factory=list)


async def award_progress_rewards(
    db: AsyncSession, user: User, *, milestones: bool = True, achievements: bool = True
) -> AwardedRewards:
    """Evaluate (and award) every milestone and/or achievement the user has
    newly become eligible for. Pass `milestones=False` / `achievements=False`
    when the triggering event can't possibly affect that kind -- e.g. a quiz
    submission only moves achievement counters, a lesson completion only
    milestone ones -- to skip the unnecessary checks."""
    result = AwardedRewards()
    if milestones:
        result.milestones = await check_and_award_milestones(db, user)
    if achievements:
        result.achievements = await check_and_award_achievements(db, user)
    return result
