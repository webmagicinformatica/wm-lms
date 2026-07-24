from uuid import UUID

from pydantic import BaseModel, Field


class CatalogSettingsUpdate(BaseModel):
    courses_page_size: int = Field(default=12, ge=1, le=100)


class CatalogSettingsRead(CatalogSettingsUpdate):
    id: UUID

    model_config = {"from_attributes": True}
