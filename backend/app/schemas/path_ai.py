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


class CopyFaq(BaseModel):
    question: str = Field(max_length=500)
    answer: str = Field(max_length=5000)


class CopyDomain(BaseModel):
    name: str = Field(max_length=300)
    weight: int | None = Field(default=None, ge=0, le=100)


class CopyCertification(BaseModel):
    exam_duration: str | None = Field(default=None, max_length=100)
    exam_questions: str | None = Field(default=None, max_length=150)
    exam_fee: str | None = Field(default=None, max_length=100)
    exam_delivery: str | None = Field(default=None, max_length=150)
    official_url: str | None = Field(default=None, max_length=1024)
    exam_domains: list[CopyDomain] | None = None


class ApplyCopy(BaseModel):
    """The admin's edits on the build review screen; given values replace
    the proposal's. description is Markdown or plain text."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=20000)
    audience: str | None = Field(default=None, max_length=5000)
    prerequisites: str | None = Field(default=None, max_length=5000)
    outcomes: list[str] | None = None
    faqs: list[CopyFaq] | None = None
    certification: CopyCertification | None = None
    stages: dict[str, str | None] | None = None  # course id -> stage label


class ApplyIn(BaseModel):
    keep: list[str] | None = None
    order: bool = False
    course_ids: list[UUID] | None = None
    # "copy" on the wire (the name would shadow BaseModel.copy).
    copy_: ApplyCopy | None = Field(default=None, alias="copy")

    model_config = {"populate_by_name": True}


class ApplyOut(BaseModel):
    kind: str
    target_id: UUID


class MissingJobOut(BaseModel):
    job_id: UUID
