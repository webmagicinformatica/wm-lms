from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, model_validator

from app.models.achievement import (
    Achievement,
    AchievementAward,
    AchievementAwardStatus,
    AchievementTriggerType,
)


class AchievementCreate(BaseModel):
    title: str
    slug: str | None = None
    description: str | None = None
    icon_url: str | None = None
    points: int = 0
    trigger_type: AchievementTriggerType
    quiz_id: UUID | None = None
    threshold: int | None = None

    @model_validator(mode="after")
    def _threshold_required_for_count_trigger(self) -> "AchievementCreate":
        if self.trigger_type == AchievementTriggerType.QUIZZES_PASSED_COUNT:
            if self.threshold is None or self.threshold < 1:
                raise ValueError("threshold must be a positive integer for this trigger type")
        return self


class AchievementUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    description: str | None = None
    icon_url: str | None = None
    points: int | None = None
    trigger_type: AchievementTriggerType | None = None
    quiz_id: UUID | None = None
    threshold: int | None = None


class AchievementRead(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    icon_url: str | None
    points: int
    trigger_type: AchievementTriggerType
    quiz_id: UUID | None
    threshold: int | None
    created_at: datetime

    model_config = {"from_attributes": True}


class AchievementStudentRead(BaseModel):
    id: UUID
    title: str
    description: str | None
    icon_url: str | None
    points: int
    trigger_type: AchievementTriggerType
    earned: bool
    earned_at: datetime | None

    @classmethod
    def from_achievement(
        cls, achievement: Achievement, award: AchievementAward | None
    ) -> "AchievementStudentRead":
        earned = award is not None and award.status == AchievementAwardStatus.AWARDED
        return cls(
            id=achievement.id,
            title=achievement.title,
            description=achievement.description,
            icon_url=achievement.icon_url,
            points=achievement.points,
            trigger_type=achievement.trigger_type,
            earned=earned,
            earned_at=award.awarded_at if earned else None,
        )


class AchievementAwardAdminRead(BaseModel):
    id: UUID
    user_id: UUID
    user_name: str
    user_email: str
    status: AchievementAwardStatus
    points_awarded: int
    awarded_at: datetime

    @classmethod
    def from_award(cls, award: AchievementAward) -> "AchievementAwardAdminRead":
        return cls(
            id=award.id,
            user_id=award.user_id,
            user_name=award.user.name,
            user_email=award.user.email,
            status=award.status,
            points_awarded=award.points_awarded,
            awarded_at=award.awarded_at,
        )


class AchievementAwardStatusUpdate(BaseModel):
    status: AchievementAwardStatus


class AchievementManualAwardRequest(BaseModel):
    user_id: UUID | None = None
    email: EmailStr | None = None

    @model_validator(mode="after")
    def _exactly_one_identifier(self) -> "AchievementManualAwardRequest":
        if (self.user_id is None) == (self.email is None):
            raise ValueError("Provide exactly one of user_id or email")
        return self
