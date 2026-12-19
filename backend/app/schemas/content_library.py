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


class ImportOut(BaseModel):
    ok: bool
    dry_run: bool
    created: bool
    stats: dict[str, int]
    log: list[str]
    mapping: dict[str, UUID] = Field(description="bundle lesson key -> lesson id")


class CourseIds(BaseModel):
    slug: str
    lessons: dict[str, UUID]
    labs: dict[str, UUID]


class LibraryCourse(BaseModel):
    slug: str
    title: str
    status: str
    sections: int
    lessons: int
    keyed_lessons: int
    labs: int
