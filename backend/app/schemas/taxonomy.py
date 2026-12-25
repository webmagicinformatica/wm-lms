from uuid import UUID

from typing import Literal

from pydantic import AliasChoices, BaseModel, Field

from app.models.taxonomy import ToolKind


class CategoryCreate(BaseModel):
    name: str
    slug: str | None = None
    parent_id: UUID | None = None


class CategoryUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    parent_id: UUID | None = None


class CategoryRead(BaseModel):
    id: UUID
    name: str
    slug: str
    parent_id: UUID | None

    model_config = {"from_attributes": True}


class TagRead(BaseModel):
    id: UUID
    name: str
    slug: str

    model_config = {"from_attributes": True}


class ToolRead(BaseModel):
    id: UUID
    name: str
    slug: str
    kind: ToolKind
    icon_url: str | None
    # UI-02: "dark" (flip in the dark theme), "light" (flip in the light theme),
    # "ok" or None (not measured yet): see app/services/icon_tone.py.
    icon_tone: Literal["dark", "light", "ok"] | None = Field(
        default=None, validation_alias=AliasChoices("current_icon_tone", "icon_tone")
    )
    # CERT only (optional).
    exam_code: str | None = None
    level: str | None = None

    model_config = {"from_attributes": True}


class ToolCreate(BaseModel):
    """Manual create, used by the admin Tools page for names that Simple
    Icons auto-match (see app/services/icon_lookup.py) can't find -- the
    admin uploads an icon directly instead."""

    name: str
    kind: ToolKind
    icon_url: str | None = None


class ToolUpdate(BaseModel):
    name: str | None = None
    icon_url: str | None = None
    exam_code: str | None = None
    level: str | None = None


# Every *Read/*CatalogItem schema across course/event/classroom/
# certification/learning_path exposes the entity's combined `tools`
# relationship (see Tool.kind) as two separate lists. Rather than duplicate
# the kind-filter at every read-schema construction site, each of those
# models exposes `tool_items`/`cert_items` properties, and the `tools`/
# `certs` fields below read from them via validation_alias -- this works
# both for FastAPI's automatic response_model(from ORM) serialization and
# for classmethod-built schemas (with populate_by_name letting callers pass
# `tools=`/`certs=` by field name instead of the alias).
def tools_field():
    return Field(validation_alias="tool_items")


def certs_field():
    return Field(validation_alias="cert_items")
