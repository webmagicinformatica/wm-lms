from uuid import UUID

from pydantic import BaseModel

from app.models.course import LessonResource, LessonResourceType

# LessonResource is authored for exactly one Lesson (unlike Lab/
# ReferenceDocument, it isn't reusable content shared across lessons), so
# there's no separate Create/Attach split -- creating one directly attaches
# it to its parent lesson.


class LessonResourceCreate(BaseModel):
    title: str
    type: LessonResourceType
    url: str
    order: int = 0


class LessonResourceUpdate(BaseModel):
    title: str | None = None
    type: LessonResourceType | None = None
    url: str | None = None
    order: int | None = None


class LessonResourceRead(BaseModel):
    id: UUID
    lesson_id: UUID
    title: str
    type: LessonResourceType
    url: str
    order: int

    model_config = {"from_attributes": True}


class LessonResourcePublicRead(BaseModel):
    """Only ever returned from get_lesson_content, which has already gated
    access to the lesson (preview or authorized) before building this -- so
    unlike LabPublicRead/ReferenceDocumentPublicRead, url is never hidden
    here; the gate lives at the route level instead."""

    id: UUID
    title: str
    type: LessonResourceType
    url: str
    order: int

    @classmethod
    def from_resource(cls, resource: LessonResource) -> "LessonResourcePublicRead":
        return cls(
            id=resource.id,
            title=resource.title,
            type=resource.type,
            url=resource.url,
            order=resource.order,
        )
