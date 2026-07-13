from uuid import UUID

from pydantic import BaseModel

from app.models.reference_document import CourseReferenceDocAttachment, ReferenceDocument

# ReferenceDocument is standalone, reusable content (owned by instructor_id,
# not by a course). Where it appears lives on CourseReferenceDocAttachment
# rows, not on the document itself.


class ReferenceDocumentCreate(BaseModel):
    title: str
    file_url: str
    file_type: str
    section_id: UUID | None = None  # only used by the course-scoped convenience create route
    order: int = 0  # ditto


class ReferenceDocumentUpdate(BaseModel):
    title: str | None = None
    file_url: str | None = None
    file_type: str | None = None


class ReferenceDocumentRead(BaseModel):
    id: UUID
    instructor_id: UUID
    title: str
    file_url: str
    file_type: str

    model_config = {"from_attributes": True}


class ReferenceDocAttachCreate(BaseModel):
    reference_document_id: UUID
    section_id: UUID | None = None
    order: int = 0


class AttachedReferenceDocRead(ReferenceDocumentRead):
    """A ReferenceDocument as it appears within one specific course (optionally a section)."""

    section_id: UUID | None
    order: int

    @classmethod
    def from_attachment(cls, attachment: CourseReferenceDocAttachment) -> "AttachedReferenceDocRead":
        doc = attachment.reference_document
        return cls(
            id=doc.id,
            instructor_id=doc.instructor_id,
            title=doc.title,
            file_url=doc.file_url,
            file_type=doc.file_type,
            section_id=attachment.section_id,
            order=attachment.order,
        )


class ReferenceDocumentPublicRead(BaseModel):
    """Catalog-safe: title/type only, no file_url until enrolled."""

    id: UUID
    section_id: UUID | None
    title: str
    file_type: str

    @classmethod
    def from_attachment(cls, attachment: CourseReferenceDocAttachment) -> "ReferenceDocumentPublicRead":
        return cls(
            id=attachment.reference_document.id,
            section_id=attachment.section_id,
            title=attachment.reference_document.title,
            file_type=attachment.reference_document.file_type,
        )
