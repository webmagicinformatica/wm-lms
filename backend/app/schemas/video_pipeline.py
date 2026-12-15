"""Video pipeline API shapes (Phase 8d, docs/course-studio.md "Video pipeline (8d)")."""

from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator


class ClaimIn(BaseModel):
    limit: int = Field(default=10, ge=1, le=50)
    course_id: UUID | None = None


class ClaimedLesson(BaseModel):
    lesson_id: UUID
    title: str
    course_id: UUID
    course_title: str
    course_slug: str
    course_url: str
    section_title: str
    section_index: int  # 1-based position of the section in the course
    lesson_index: int  # 1-based position of the lesson in its section
    text: str
    prev_title: str | None
    next_title: str | None


class ClaimOut(BaseModel):
    lessons: list[ClaimedLesson]


class ReleaseOut(BaseModel):
    released: bool


class UploadOut(BaseModel):
    upload_id: UUID
    video_put_url: str
    captions_put_url: str
    # WebVTT chapters (one cue per chapter); optional, same expiry as the others.
    chapters_put_url: str
    expires_at: datetime


class AttachBlob(BaseModel):
    source: Literal["blob"]
    upload_id: UUID
    duration_seconds: int | None = Field(default=None, ge=1, le=36000)


class AttachYouTube(BaseModel):
    source: Literal["youtube"]
    youtube_id: str = Field(pattern=r"^[A-Za-z0-9_-]{11}$")
    duration_seconds: int | None = Field(default=None, ge=1, le=36000)


AttachIn = Annotated[AttachBlob | AttachYouTube, Field(discriminator="source")]


class TrackAttachIn(BaseModel):
    """Attach an uploaded other-language video (Phase 9c)."""

    upload_id: UUID
    duration_seconds: int | None = Field(default=None, ge=1, le=36000)


class LabAttachIn(BaseModel):
    """Attach an uploaded lab walkthrough (P9-30). Blob only: `source` may be
    sent as "blob" (the lesson attach body) or left out."""

    source: Literal["blob"] = "blob"
    upload_id: UUID
    duration_seconds: int | None = Field(default=None, ge=1, le=36000)


class AttachOut(BaseModel):
    attached: bool
    video_url: str


class EmptyCourse(BaseModel):
    course_id: UUID
    title: str
    slug: str
    status: str
    description: str
    who_this_is_for: list[str]
    prerequisites: list[str]
    learning_outcomes: list[str]
    tags: list[str]
    category: str | None


class _Titled(BaseModel):
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("can't be empty")
        return v


class OutlineLessonIn(_Titled):
    body_markdown: str = Field(max_length=60000)
    minutes: int | None = Field(default=None, ge=1, le=120)


class OutlineSectionIn(_Titled):
    lessons: list[OutlineLessonIn] = Field(min_length=1, max_length=40)


class OutlineIn(BaseModel):
    sections: list[OutlineSectionIn] = Field(min_length=1, max_length=40)
    description_markdown: str | None = Field(default=None, max_length=20000)

    @model_validator(mode="after")
    def total_lessons(self):
        if sum(len(sec.lessons) for sec in self.sections) > 300:
            raise ValueError("An outline can have at most 300 lessons in total.")
        return self


class OutlineSectionOut(BaseModel):
    id: UUID
    title: str
    lesson_ids: list[UUID]


class OutlineOut(BaseModel):
    sections: list[OutlineSectionOut]


class PipelineStatus(BaseModel):
    claimed: int
    attached_blob: int
    attached_youtube: int
    remaining_lessons: int
    empty_courses: int


class PipelineCourse(BaseModel):
    id: UUID
    title: str
    status: str
    remaining_lessons: int


class AdminPipelineStatus(PipelineStatus):
    """The admin view: the same numbers plus the courses the pipeline can work
    on, for the priority list."""

    courses: list[PipelineCourse]
