from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.slugify import slugify
from app.models.taxonomy import Tag, Tool, ToolKind
from app.services.icon_lookup import lookup_icon_url
from app.services.icon_tone import classify_tool


async def get_or_create_tags(db: AsyncSession, names: list[str]) -> list[Tag]:
    """Resolves a list of free-typed tag names to Tag rows, creating any that
    don't exist yet (matched case-insensitively via slug). Order/duplicates
    in `names` are collapsed since tags are an unordered set per item."""
    tags: list[Tag] = []
    seen_slugs: set[str] = set()

    for raw_name in names:
        name = raw_name.strip()
        if not name:
            continue
        slug = slugify(name)
        if not slug or slug in seen_slugs:
            continue
        seen_slugs.add(slug)

        tag = await db.scalar(select(Tag).where(Tag.slug == slug))
        if tag is None:
            tag = Tag(name=name, slug=slug)
            db.add(tag)
            await db.flush()
        tags.append(tag)

    return tags


async def get_or_create_tools(db: AsyncSession, names: list[str], kind: ToolKind) -> list[Tool]:
    """Resolves free-typed tool/cert names to Tool rows (matched case-
    insensitively via slug, scoped to `kind` so "AWS" the tool and "AWS" the
    cert don't collide), creating any that don't exist yet. On create, makes
    a best-effort attempt to auto-match an icon from Simple Icons -- if that
    fails the Tool is created with icon_url=None and an admin can fill it in
    later via the Tools admin page without affecting content already tagged
    with it (same row, just gets an icon_url once edited)."""
    tools: list[Tool] = []
    seen_slugs: set[str] = set()

    for raw_name in names:
        name = raw_name.strip()
        if not name:
            continue
        slug = slugify(name)
        if not slug or slug in seen_slugs:
            continue
        seen_slugs.add(slug)

        tool = await db.scalar(select(Tool).where(Tool.slug == slug, Tool.kind == kind))
        if tool is None:
            icon_url = await lookup_icon_url(name)
            tool = Tool(name=name, slug=slug, kind=kind, icon_url=icon_url)
            await classify_tool(tool)  # UI-02: light/dark tone of the new logo
            db.add(tool)
            await db.flush()
        tools.append(tool)

    return tools


async def create_mixed_tools(db: AsyncSession, tool_names: list[str], cert_names: list[str]) -> list[Tool]:
    """Resolves a new entity's tool_names + cert_names into the combined
    list stored on its single `tools` relationship (kind distinguishes the
    two on read)."""
    tools = await get_or_create_tools(db, tool_names, ToolKind.TOOL)
    certs = await get_or_create_tools(db, cert_names, ToolKind.CERT)
    return tools + certs


async def update_mixed_tools(
    db: AsyncSession,
    current: list[Tool],
    tool_names: list[str] | None,
    cert_names: list[str] | None,
) -> list[Tool] | None:
    """Applies a partial tool_names/cert_names PATCH to an entity's combined
    tools+certs collection, preserving whichever kind wasn't included in the
    payload -- including any non-TOOL/CERT kind rows (e.g. a Classroom's
    HIRING_PARTNER/FINANCING_PARTNER rows), which this never touches.
    Returns None (meaning "leave the relationship alone") if neither field
    was sent."""
    if tool_names is None and cert_names is None:
        return None
    tools = (
        await get_or_create_tools(db, tool_names, ToolKind.TOOL)
        if tool_names is not None
        else [t for t in current if t.kind == ToolKind.TOOL]
    )
    certs = (
        await get_or_create_tools(db, cert_names, ToolKind.CERT)
        if cert_names is not None
        else [t for t in current if t.kind == ToolKind.CERT]
    )
    other = [t for t in current if t.kind not in (ToolKind.TOOL, ToolKind.CERT)]
    return tools + certs + other
