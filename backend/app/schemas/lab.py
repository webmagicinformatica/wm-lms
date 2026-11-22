from uuid import UUID

from pydantic import BaseModel, Field

from app.models.lab import CourseLabAttachment, Lab, LabVideoProvider
from app.schemas.lab_resource import LabResourcePublicRead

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
    simulator: str | None = None
    resources: list[LabResourcePublicRead] = []

    @classmethod
    def from_attachment(cls, attachment: CourseLabAttachment) -> "LabPublicRead":
        return cls(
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
    def from_lab(cls, lab: Lab, section_id: UUID | None = None, order: int = 0) -> "LabPublicRead":
        """Used by get_lab_content, where the caller is already authorized to
        see the full body/resources. lab.resources must be eager-loaded."""
        return cls(
            id=lab.id,
            section_id=section_id,
            order=order,
            title=lab.title,
            duration_seconds=lab.duration_seconds,
            is_preview=lab.is_preview,
            description=lab.description,
            video_url=lab.video_url,
            simulator=lab.simulator,
            resources=[
                LabResourcePublicRead.from_resource(r) for r in sorted(lab.resources, key=lambda r: r.order)
            ],
        )
