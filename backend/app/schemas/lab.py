from uuid import UUID

from pydantic import BaseModel

from app.models.lab import CourseLabAttachment, Lab, LabType

# Lab is standalone, reusable content (owned by instructor_id, not by a
# course). Where it appears — which course/section, at what position — lives
# on CourseLabAttachment rows, not on the Lab itself.


class LabCreate(BaseModel):
    title: str
    description: str | None = None
    type: LabType
    file_url: str | None = None
    external_url: str | None = None
    sandbox_config: dict | None = None
    duration_seconds: int | None = None
    section_id: UUID | None = None  # only used by the course-scoped convenience create route
    order: int = 0  # ditto


class LabUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    type: LabType | None = None
    file_url: str | None = None
    external_url: str | None = None
    sandbox_config: dict | None = None
    duration_seconds: int | None = None


class LabRead(BaseModel):
    id: UUID
    instructor_id: UUID
    title: str
    description: str | None
    type: LabType
    file_url: str | None
    external_url: str | None
    sandbox_config: dict | None
    duration_seconds: int | None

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
            type=lab.type,
            file_url=lab.file_url,
            external_url=lab.external_url,
            sandbox_config=lab.sandbox_config,
            duration_seconds=lab.duration_seconds,
            section_id=attachment.section_id,
            order=attachment.order,
        )


class LabPublicRead(BaseModel):
    """Catalog-safe: title/type only, no file_url/external_url until enrolled."""

    id: UUID
    section_id: UUID | None
    title: str
    type: LabType
    duration_seconds: int | None

    @classmethod
    def from_attachment(cls, attachment: CourseLabAttachment) -> "LabPublicRead":
        return cls(
            id=attachment.lab.id,
            section_id=attachment.section_id,
            title=attachment.lab.title,
            type=attachment.lab.type,
            duration_seconds=attachment.lab.duration_seconds,
        )
