"""Content library API shapes (P10-11): service tokens (admin) and the wm-content course import."""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class ServiceTokenRead(BaseModel):
    scope: str
    label: str
    has_token: bool
    hint: str | None = None
    created_at: datetime | None = None
    created_by_name: str | None = None
    last_used_at: datetime | None = None


class ServiceTokenCreated(ServiceTokenRead):
    token: str  # shown once; only its sha256 is stored


class ImportIn(BaseModel):
    bundle: dict[str, Any]
    dry_run: bool = True
    replace: bool = False
    clear_progress: bool = False
    # OC3 (owner, 24 Dec): with replace, rebuild an old Published course in place; YouTube-only lessons and labs
    # are deleted after the backup. Status, price and enrolments stay.
    rebuild_published: bool = False


class ImportOut(BaseModel):
    ok: bool
    dry_run: bool
    created: bool
    stats: dict[str, int]
    log: list[str]
    mapping: dict[str, UUID] = Field(description="bundle lesson key -> lesson id")


class LessonVideoState(BaseModel):
    """What a keyed lesson already has, for the renderer sync (P10-13): it writes job files only for what's missing."""

    video: bool = Field(description="the lesson has an English video (any source)")
    pipeline: bool = Field(description="that video is the pipeline's own Blob upload (a Hindi track can be added)")
    hi: bool = Field(description="the lesson has an attached Hindi track")
    claimed: bool = Field(description="the lesson has a live video pipeline claim (uploads need one until P10-20)")


class LabVideoState(BaseModel):
    """What a keyed lab already has, for the renderer sync's lab jobs (LV-04)."""

    video: bool = Field(description="the lab has a walkthrough video (any source)")
    pipeline: bool = Field(description="that video is the pipeline's own Blob upload")
    hi: bool = Field(description="the lab has an attached Hindi track")


class CourseIds(BaseModel):
    slug: str
    status: str
    lessons: dict[str, UUID]
    labs: dict[str, UUID]
    videos: dict[str, LessonVideoState] = Field(description="lesson key -> what the lesson already has")
    lab_videos: dict[str, LabVideoState] = Field(default_factory=dict, description="lab key -> what the lab already has (LV-04)")


class LibraryCourse(BaseModel):
    slug: str
    title: str
    status: str
    sections: int
    lessons: int
    keyed_lessons: int
    labs: int
