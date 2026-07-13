from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.instructor_slot import InstructorSlotStatus


class InstructorSlotCreate(BaseModel):
    """ends_at isn't caller-supplied -- every slot is a fixed 30-minute
    block (see SLOT_DURATION in api/routes/instructor_slots.py), so the
    instructor only picks a start time."""

    starts_at: datetime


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


class InstructorSlotPublicRead(BaseModel):
    """What a browsing student sees before booking -- just that the slot
    exists and is open, no identity of anyone else."""

    id: UUID
    starts_at: datetime
    ends_at: datetime

    model_config = {"from_attributes": True}


class InstructorSlotBookRequest(BaseModel):
    topic: str | None = None
