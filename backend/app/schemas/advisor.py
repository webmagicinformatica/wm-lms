from datetime import datetime, time
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.models.advisor import AdvisorEnquiryStatus, AdvisorSlotStatus


class AdvisorSlotCreate(BaseModel):
    """ends_at isn't caller-supplied -- it's computed from starts_at +
    duration_minutes (default 15, admin-configurable), matching
    InstructorSlotCreate's shape."""

    starts_at: datetime
    duration_minutes: int = Field(default=15, ge=5, le=120, multiple_of=5)
    advisor_name: str | None = Field(default=None, max_length=255)


class AdvisorSlotRead(BaseModel):
    """Full detail -- returned to admins managing the slot pool."""

    id: UUID
    starts_at: datetime
    ends_at: datetime
    status: AdvisorSlotStatus
    advisor_name: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class AdvisorSlotPage(BaseModel):
    items: list[AdvisorSlotRead]
    total: int
    page: int
    page_size: int


class AdvisorSlotPublicRead(BaseModel):
    """What a browsing visitor sees before booking."""

    id: UUID
    starts_at: datetime
    ends_at: datetime
    advisor_name: str | None

    model_config = {"from_attributes": True}


class AdvisorEnquiryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    phone: str = Field(min_length=1, max_length=32)
    message: str | None = Field(default=None, max_length=2000)


class AdvisorEnquiryRead(BaseModel):
    id: UUID
    slot_id: UUID | None
    slot_starts_at: datetime | None
    name: str
    email: str
    phone: str
    message: str | None
    meet_link: str | None
    status: AdvisorEnquiryStatus
    created_at: datetime


class AdvisorEnquiryStatusUpdate(BaseModel):
    status: AdvisorEnquiryStatus


class AdvisorAvailabilityRuleCreate(BaseModel):
    """day_of_week/start_time/end_time are all UTC (0=Monday..6=Sunday),
    matching InstructorAvailabilityRuleCreate."""

    day_of_week: int = Field(ge=0, le=6)
    start_time: time
    end_time: time
    slot_duration_minutes: int = Field(default=15, ge=5, le=120, multiple_of=5)
    advisor_name: str | None = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def _check_time_range(self) -> "AdvisorAvailabilityRuleCreate":
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be later than start_time (same UTC day, no overnight rules)")
        return self


class AdvisorAvailabilityRuleRead(BaseModel):
    id: UUID
    day_of_week: int
    start_time: time
    end_time: time
    slot_duration_minutes: int
    advisor_name: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AdvisorAvailabilityRuleUpdate(BaseModel):
    is_active: bool
