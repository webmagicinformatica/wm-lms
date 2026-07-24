from uuid import UUID

from pydantic import BaseModel

from app.models.lab import LabResource, LabResourceType

# LabResource is authored for exactly one Lab (same shape/purpose as
# LessonResource, just scoped to a Lab instead) -- creating one directly
# attaches it to its parent lab.


class LabResourceCreate(BaseModel):
    title: str
    type: LabResourceType
    url: str
    order: int = 0


class LabResourceUpdate(BaseModel):
    title: str | None = None
    type: LabResourceType | None = None
    url: str | None = None
    order: int | None = None


class LabResourceRead(BaseModel):
    id: UUID
    lab_id: UUID
    title: str
    type: LabResourceType
    url: str
    order: int

    model_config = {"from_attributes": True}


class LabResourcePublicRead(BaseModel):
    """Only ever returned from get_lab_content, which has already gated
    access to the lab (authorize_lab_access) before building this -- mirrors
    LessonResourcePublicRead."""

    id: UUID
    title: str
    type: LabResourceType
    url: str
    order: int

    @classmethod
    def from_resource(cls, resource: LabResource) -> "LabResourcePublicRead":
        return cls(
            id=resource.id,
            title=resource.title,
            type=resource.type,
            url=resource.url,
            order=resource.order,
        )
