from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, Field, StringConstraints

from app.models.lab import CourseLabAttachment, Lab, LabVideoProvider
from app.schemas.lab_resource import LabResourcePublicRead
from app.schemas.video_track import VideoTrackRead, learner_video_tracks
from app.services.storage import (
    pipeline_lab_video_blob,
    playable_captions_url,
    playable_chapters_url,
    playable_video_url,
)

# Lab is standalone, reusable content (owned by instructor_id, not by a
# course). Where it appears — which course/section, at what position — lives
# on CourseLabAttachment rows, not on the Lab itself.


class LabCreate(BaseModel):
    title: str
    description: str | None = None
    video_url: str | None = None
    video_provider: LabVideoProvider | None = None
    duration_seconds: int | None = None
    is_preview: bool = False
    simulator: str | None = Field(default=None, max_length=64)
    section_id: UUID | None = None  # only used by the course-scoped convenience create route
    order: int = 0  # ditto


class LabUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    video_url: str | None = None
    video_provider: LabVideoProvider | None = None
    duration_seconds: int | None = None
    is_preview: bool | None = None
    simulator: str | None = Field(default=None, max_length=64)


class LabRead(BaseModel):
    id: UUID
    instructor_id: UUID
    title: str
    description: str | None
    video_url: str | None
    video_provider: LabVideoProvider | None
    duration_seconds: int | None
    is_preview: bool = False
    simulator: str | None = None
    # Languages with a pipeline video besides English (P9-30), e.g. ["hi"].
    video_languages: list[str] = []
    # Stable content-library key (P10-02), read-only: set by the importers, never edited in the UI.
    key: str | None = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_lab(cls, lab: Lab) -> "LabRead":
        return cls.model_validate(lab)


class LabAttachCreate(BaseModel):
    lab_id: UUID
    section_id: UUID | None = None
    order: int = 0


class AttachedLabRead(LabRead):
    """A Lab as it appears within one specific course (optionally a section)."""

    section_id: UUID | None
    order: int

    @classmethod
    def from_attachment(cls, attachment: CourseLabAttachment) -> "AttachedLabRead":
        lab = attachment.lab
        return cls(
            id=lab.id,
            instructor_id=lab.instructor_id,
            title=lab.title,
            description=lab.description,
            video_url=lab.video_url,
            video_provider=lab.video_provider,
            duration_seconds=lab.duration_seconds,
            is_preview=lab.is_preview,
            simulator=lab.simulator,
            video_languages=lab.video_languages,
            key=lab.key,
            section_id=attachment.section_id,
            order=attachment.order,
        )


class LabPublicRead(BaseModel):
    """Catalog-safe by default: title/duration only. description/video_url
    (the lab's actual content) and resources are only populated by
    get_lab_content, once authorize_lab_access has confirmed the caller may
    see them -- same split as LessonPublicRead's from_attachment (catalog)
    vs from_lesson (content)."""

    id: UUID
    section_id: UUID | None
    order: int
    title: str
    duration_seconds: int | None
    is_preview: bool = False
    description: str | None = None
    video_url: str | None = None
    # P9-30, like LessonPublicRead: read links for our own Blob walkthroughs.
    captions_url: str | None = None
    chapters_url: str | None = None
    video_tracks: list[VideoTrackRead] = []
    simulator: str | None = None
    resources: list[LabResourcePublicRead] = []
    # P10-22: the caller marked this lab done (False when logged out or not computed).
    completed: bool = False
    # LU-02: the caller's ticked steps and clean-up items (keys from the lab page's guide reader). None when logged out.
    checklist: "LabChecklistRead | None" = None

    @classmethod
    def from_attachment(cls, attachment: CourseLabAttachment, completed: bool = False) -> "LabPublicRead":
        return cls(
            completed=completed,
            id=attachment.lab.id,
            section_id=attachment.section_id,
            order=attachment.order,
            title=attachment.lab.title,
            duration_seconds=attachment.lab.duration_seconds,
            is_preview=attachment.lab.is_preview,
            # Public: only says "this is a practice lab" (badge in the
            # curriculum); the lab itself still needs enrollment to open.
            simulator=attachment.lab.simulator,
        )

    @classmethod
    def from_lab(
        cls,
        lab: Lab,
        section_id: UUID | None = None,
        order: int = 0,
        completed: bool = False,
        checklist: "LabChecklistRead | None" = None,
    ) -> "LabPublicRead":
        """Used by get_lab_content, where the caller is already authorized to
        see the full body/resources. lab.resources must be eager-loaded.
        The lab's own pipeline walkthrough gets short-lived read links."""
        # Only this lab's own pipeline walkthrough is ever signed: an S3 lab
        # pointing at another blob (a paid lesson's video) stays unsigned.
        own = lab.video_provider == LabVideoProvider.S3 and pipeline_lab_video_blob(lab.video_url, lab.id) is not None
        tracks = [t for t in lab.video_tracks if pipeline_lab_video_blob(t.video_url, lab.id)] if own else []
        return cls(
            completed=completed,
            checklist=checklist,
            id=lab.id,
            section_id=section_id,
            order=order,
            title=lab.title,
            duration_seconds=lab.duration_seconds,
            is_preview=lab.is_preview,
            description=lab.description,
            video_url=playable_video_url(lab.video_url) if own else lab.video_url,
            captions_url=playable_captions_url(lab.video_url) if own else None,
            chapters_url=playable_chapters_url(lab.video_url) if own else None,
            video_tracks=learner_video_tracks(own, lab.video_url, tracks),
            simulator=lab.simulator,
            resources=[
                LabResourcePublicRead.from_resource(r) for r in sorted(lab.resources, key=lambda r: r.order)
            ],
        )


# A key is short text made by the lab page ("s-create-the-bucket", "c-delete-the-bucket"); a guide has at most a
# few dozen steps and clean-up items, so these caps only stop junk.
ChecklistKey = Annotated[str, StringConstraints(min_length=1, max_length=80, pattern=r"^[a-z0-9-]+$")]


class LabChecklistRead(BaseModel):
    steps: list[str] = []
    cleanup: list[str] = []


class LabChecklistUpdate(BaseModel):
    steps: list[ChecklistKey] = Field(default_factory=list, max_length=100)
    cleanup: list[ChecklistKey] = Field(default_factory=list, max_length=100)


LabPublicRead.model_rebuild()
