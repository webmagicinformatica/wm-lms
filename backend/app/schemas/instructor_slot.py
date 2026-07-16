from datetime import datetime, time
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.instructor_slot import InstructorSlotStatus


class InstructorSlotCreate(BaseModel):
    """ends_at isn't caller-supplied -- it's computed from starts_at +
    duration_minutes (default 15, configurable by whoever's creating the
    slot -- admin or instructor).

    instructor_id is only honored when the caller is an admin creating a
    slot on behalf of another instructor -- ignored for instructors, who
    always create their own."""

    starts_at: datetime
    duration_minutes: int = Field(default=15, ge=5, le=120, multiple_of=5)
    instructor_id: UUID | None = None


class InstructorSlotRead(BaseModel):
    """Full detail, including who booked it (if anyone) -- returned to the
    instructor managing their own slots, and to the student who booked/holds
    the slot in question (their own name, not another student's)."""

    id: UUID
    instructor_id: UUID
    starts_at: datetime
    ends_at: datetime
    status: InstructorSlotStatus
    student_id: UUID | None
    student_name: str | None
    topic: str | None
    meeting_url: str | None
    created_at: datetime
    booked_at: datetime | None


class InstructorSlotPage(BaseModel):
    items: list[InstructorSlotRead]
    total: int
    page: int
    page_size: int


class InstructorSlotPublicRead(BaseModel):
    """What a browsing student sees before booking -- just that the slot
    exists and is open, no identity of anyone else."""

    id: UUID
    starts_at: datetime
    ends_at: datetime

    model_config = {"from_attributes": True}


class InstructorSlotBookRequest(BaseModel):
    topic: str | None = None


class InstructorAvailabilityRuleCreate(BaseModel):
    """day_of_week/start_time/end_time are all UTC (0=Monday..6=Sunday).
    instructor_id is admin-only, same override semantics as
    InstructorSlotCreate. slot_duration_minutes controls how the
    start_time-end_time window is sliced into individual bookable slots."""

    day_of_week: int = Field(ge=0, le=6)
    start_time: time
    end_time: time
    slot_duration_minutes: int = Field(default=15, ge=5, le=120, multiple_of=5)
    instructor_id: UUID | None = None

    @model_validator(mode="after")
    def _check_time_range(self) -> "InstructorAvailabilityRuleCreate":
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be later than start_time (same UTC day, no overnight rules)")
        return self


class InstructorAvailabilityRuleRead(BaseModel):
    id: UUID
    instructor_id: UUID
    day_of_week: int
    start_time: time
    end_time: time
    slot_duration_minutes: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class InstructorAvailabilityRuleUpdate(BaseModel):
    is_active: bool


class InstructorCalendarCcRead(BaseModel):
    calendar_cc_email: str | None


class InstructorCalendarCcUpdate(BaseModel):
    """instructor_id is admin-only, same override semantics as
    InstructorSlotCreate."""

    calendar_cc_email: str | None = None
    instructor_id: UUID | None = None
