from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, model_validator

from app.models.job import ApplyMethod, EmploymentType, JobStatus
from app.schemas.taxonomy import CategoryRead, TagRead


class JobCreate(BaseModel):
    title: str
    slug: str | None = None
    company_name: str
    description: str | None = None
    location: str | None = None
    employment_type: EmploymentType
    apply_method: ApplyMethod
    apply_url: str | None = None
    apply_email: str | None = None
    category_id: UUID | None = None
    tag_names: list[str] = []

    @model_validator(mode="after")
    def _apply_target_matches_method(self) -> "JobCreate":
        if self.apply_method == ApplyMethod.EXTERNAL_LINK and not self.apply_url:
            raise ValueError("apply_url is required when apply_method is EXTERNAL_LINK")
        if self.apply_method == ApplyMethod.EMAIL and not self.apply_email:
            raise ValueError("apply_email is required when apply_method is EMAIL")
        return self


class JobUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    company_name: str | None = None
    description: str | None = None
    location: str | None = None
    employment_type: EmploymentType | None = None
    apply_method: ApplyMethod | None = None
    apply_url: str | None = None
    apply_email: str | None = None
    status: JobStatus | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None
    # Cross-field (apply_method vs apply_url/apply_email) consistency can't be
    # validated here since a PATCH may only touch one side of the pair --
    # the route handler re-validates the merged row before committing.


class JobRead(BaseModel):
    id: UUID
    title: str
    slug: str
    company_name: str
    description: str | None
    location: str | None
    employment_type: EmploymentType
    apply_method: ApplyMethod
    apply_url: str | None
    apply_email: str | None
    status: JobStatus
    category: CategoryRead | None
    tags: list[TagRead]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
