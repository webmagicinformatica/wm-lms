"""AI for learning paths and certification tracks (Phase 8c): admin API
shapes (docs/course-studio.md "Paths and certifications (8c)")."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class ProposalCreate(BaseModel):
    kind: Literal["path", "certification"]
    action: Literal["build", "improve", "domains"]
    goal: str | None = Field(default=None, max_length=300)
    audience: str | None = Field(default=None, max_length=500)
    level: Literal["beginner", "intermediate", "advanced"] | None = None
    target_id: UUID | None = None

    @field_validator("goal", "audience")
    @classmethod
    def _blank_to_none(cls, v: str | None) -> str | None:
        return (v or "").strip() or None


class ProposalOut(BaseModel):
    id: UUID
    kind: str
    action: str
    target_id: UUID | None
    goal: str | None
    status: str
    error: str | None
    cost_inr: float
    created_at: datetime
    proposal: dict | None


class ApplyIn(BaseModel):
    keep: list[str] | None = None
    order: bool = False
    course_ids: list[UUID] | None = None


class ApplyOut(BaseModel):
    kind: str
    target_id: UUID


class MissingJobOut(BaseModel):
    job_id: UUID
