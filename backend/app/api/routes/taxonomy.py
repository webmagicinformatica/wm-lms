import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.core.slugify import slugify
from app.database import get_db
from app.models.blog import BlogPost
from app.models.certification import Certification
from app.models.course import Course
from app.models.event import Event
from app.models.learning_path import LearningPath
from app.models.taxonomy import (
    Category,
    Tag,
    Tool,
    ToolKind,
    certification_tools,
    classroom_tools,
    course_tools,
    event_tools,
    learning_path_tools,
)
from app.models.user import Role, User
from app.schemas.taxonomy import (
    CategoryCreate,
    CategoryRead,
    CategoryUpdate,
    TagRead,
    ToolCreate,
    ToolRead,
    ToolUpdate,
)
from app.services.icon_lookup import lookup_icon_url
from app.services.icon_tone import classify_tool

router = APIRouter(prefix="/api", tags=["taxonomy"])


async def _unique_slug(db: AsyncSession, name: str) -> str:
    base = slugify(name) or "category"
    slug = base
    while await db.scalar(select(Category).where(Category.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


@router.post(
    "/admin/categories", response_model=CategoryRead, status_code=status.HTTP_201_CREATED
)
async def create_category(
    payload: CategoryCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Category:
    slug = payload.slug or await _unique_slug(db, payload.name)
    category = Category(name=payload.name, slug=slug, parent_id=payload.parent_id)
    db.add(category)
    await db.commit()
    await db.refresh(category)
    return category


@router.get("/admin/categories", response_model=list[CategoryRead])
async def list_categories_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Category]:
    query = select(Category).order_by(Category.name)
    return list(await db.scalars(query))


@router.patch("/admin/categories/{category_id}", response_model=CategoryRead)
async def update_category(
    category_id: UUID,
    payload: CategoryUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Category:
    category = await db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(category, field, value)
    await db.commit()
    await db.refresh(category)
    return category


@router.delete("/admin/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    category = await db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    has_children = await db.scalar(
        select(Category.id).where(Category.parent_id == category_id).limit(1)
    )
    if has_children:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Delete or reassign subcategories before deleting this category",
        )

    for model in (Course, Event, LearningPath, Certification, BlogPost):
        in_use = await db.scalar(
            select(model.id).where(model.category_id == category_id).limit(1)
        )
        if in_use:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Reassign items using this category before deleting it",
            )

    await db.delete(category)
    await db.commit()


@router.get("/admin/tags", response_model=list[TagRead])
async def list_tags_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Tag]:
    query = select(Tag).order_by(Tag.name)
    return list(await db.scalars(query))


@router.get("/catalog/categories", response_model=list[CategoryRead])
async def list_categories_public(db: AsyncSession = Depends(get_db)) -> list[Category]:
    query = select(Category).order_by(Category.name)
    return list(await db.scalars(query))


# --- Tools, Certs & Company logos ---
# TOOL/CERT rows are free-typed via tool_names/cert_names on course/event/
# classroom/certification/learning_path (a learning path may be TECHNOLOGY or
# CAREER_TRACK kind -- see get_or_create_tools in services/taxonomy.py, which
# auto-matches an icon on first use). This admin surface is for fixing up
# names/icons after the fact -- renaming a Tool, or uploading an icon by hand
# for a name Simple Icons couldn't auto-match. HIRING_PARTNER/FINANCING_PARTNER
# rows are pure admin-managed CRUD (hand-uploaded logo, no auto-match) and are
# only ever attached to a Classroom via its own "Companies" tab.

TOOL_JOIN_TABLES = (
    course_tools,
    event_tools,
    learning_path_tools,
    certification_tools,
    classroom_tools,
)


@router.get("/admin/tools", response_model=list[ToolRead])
async def list_tools_admin(
    kind: ToolKind | None = None,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Tool]:
    query = select(Tool).order_by(Tool.name)
    if kind is not None:
        query = query.where(Tool.kind == kind)
    return list(await db.scalars(query))


@router.post("/admin/tools", response_model=ToolRead, status_code=status.HTTP_201_CREATED)
async def create_tool(
    payload: ToolCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Tool:
    slug = await _unique_tool_slug(db, payload.name, payload.kind)
    # Same best-effort Simple Icons auto-match as the free-typed
    # tool_names/cert_names path (see get_or_create_tools) -- only attempted
    # when the admin didn't already upload an icon by hand. Simple Icons
    # covers plenty of well-known employers too, so this runs for all four
    # kinds; a miss just leaves icon_url None same as today, fillable by
    # hand.
    icon_url = payload.icon_url
    if icon_url is None:
        icon_url = await lookup_icon_url(payload.name)
    tool = Tool(name=payload.name, slug=slug, kind=payload.kind, icon_url=icon_url)
    # UI-02: measure the logo now so it shows right in both themes at once.
    await classify_tool(tool)
    db.add(tool)
    await db.commit()
    await db.refresh(tool)
    return tool


async def _unique_tool_slug(db: AsyncSession, name: str, kind: ToolKind) -> str:
    base = slugify(name) or "tool"
    slug = base
    while await db.scalar(select(Tool).where(Tool.slug == slug, Tool.kind == kind)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


@router.patch("/admin/tools/{tool_id}", response_model=ToolRead)
async def update_tool(
    tool_id: UUID,
    payload: ToolUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Tool:
    tool = await db.get(Tool, tool_id)
    if tool is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tool not found")
    updates = payload.model_dump(exclude_unset=True)
    if "name" in updates and updates["name"] != tool.name:
        tool.slug = await _unique_tool_slug(db, updates["name"], tool.kind)
    for field, value in updates.items():
        setattr(tool, field, value)
    await classify_tool(tool)  # UI-02: no-op unless the logo changed
    await db.commit()
    await db.refresh(tool)
    return tool


@router.delete("/admin/tools/{tool_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_tool(
    tool_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    tool = await db.get(Tool, tool_id)
    if tool is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tool not found")

    for join_table in TOOL_JOIN_TABLES:
        in_use = await db.scalar(
            select(join_table.c.tool_id).where(join_table.c.tool_id == tool_id).limit(1)
        )
        if in_use:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Remove this tool/cert from content using it before deleting it",
            )

    await db.delete(tool)
    await db.commit()
