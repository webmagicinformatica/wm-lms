from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, model_validator

from app.models.milestone import Milestone, MilestoneAward, MilestoneAwardStatus, MilestoneTriggerType


class MilestoneCreate(BaseModel):
    title: str
    slug: str | None = None
    description: str | None = None
    icon_url: str | None = None
    points: int = 0
    trigger_type: MilestoneTriggerType
    threshold: int | None = None
    learning_path_id: UUID | None = None

    @model_validator(mode="after")
    def _threshold_required_for_count_triggers(self) -> "MilestoneCreate":
        if self.trigger_type in (
            MilestoneTriggerType.COURSES_COMPLETED,
            MilestoneTriggerType.CERTIFICATES_EARNED,
        ):
            if self.threshold is None or self.threshold < 1:
                raise ValueError("threshold must be a positive integer for this trigger type")
        return self


class MilestoneUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    description: str | None = None
    icon_url: str | None = None
    points: int | None = None
    trigger_type: MilestoneTriggerType | None = None
    threshold: int | None = None
    learning_path_id: UUID | None = None


class MilestoneRead(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    icon_url: str | None
    points: int
    trigger_type: MilestoneTriggerType
    threshold: int | None
    learning_path_id: UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}


class MilestoneStudentRead(BaseModel):
    id: UUID
    title: str
    description: str | None
    icon_url: str | None
    points: int
    trigger_type: MilestoneTriggerType
    threshold: int | None
    learning_path_id: UUID | None
    earned: bool
    earned_at: datetime | None

    @classmethod
    def from_milestone(
        cls, milestone: Milestone, award: MilestoneAward | None
    ) -> "MilestoneStudentRead":
        earned = award is not None and award.status == MilestoneAwardStatus.AWARDED
        return cls(
            id=milestone.id,
            title=milestone.title,
            description=milestone.description,
            icon_url=milestone.icon_url,
            points=milestone.points,
            trigger_type=milestone.trigger_type,
            threshold=milestone.threshold,
            learning_path_id=milestone.learning_path_id,
            earned=earned,
            earned_at=award.awarded_at if earned else None,
        )


class MilestoneAwardAdminRead(BaseModel):
    id: UUID
    user_id: UUID
    user_name: str
    user_email: str
    status: MilestoneAwardStatus
    points_awarded: int
    awarded_at: datetime

    @classmethod
    def from_award(cls, award: MilestoneAward) -> "MilestoneAwardAdminRead":
        return cls(
            id=award.id,
            user_id=award.user_id,
            user_name=award.user.name,
            user_email=award.user.email,
            status=award.status,
            points_awarded=award.points_awarded,
            awarded_at=award.awarded_at,
        )


class MilestoneAwardStatusUpdate(BaseModel):
    status: MilestoneAwardStatus


class MilestoneManualAwardRequest(BaseModel):
    user_id: UUID | None = None
    email: EmailStr | None = None

    @model_validator(mode="after")
    def _exactly_one_identifier(self) -> "MilestoneManualAwardRequest":
        if (self.user_id is None) == (self.email is None):
            raise ValueError("Provide exactly one of user_id or email")
        return self
