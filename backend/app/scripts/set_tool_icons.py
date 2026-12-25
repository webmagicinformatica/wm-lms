"""Official logos for tools that have none, and missing course-tool links (TL-01..05).

Reads app/scripts/data/tool_icons/manifest.json:

- "icons": one entry per tool (matched by name, case-insensitive, and kind). Each
  entry gives a "file" in data/tool_icons/files/ (an official logo, uploaded to
  blob storage under tool-icons/, the same place as the admin's uploads) or a
  "url" (an official mark already hosted, e.g. Simple Icons). A tool that already
  has a logo is left alone unless the entry says "replace": true.
- "course_tools": course slug -> tool names to link to that course. Only adds
  links to tools that exist; never removes one.

Official files only (owner decision P10-46): nothing here is drawn or generated.
Sources are listed per entry and in data/tool_icons/README.md.

Usage:
  python -m app.scripts.set_tool_icons            dry run: prints what would change
  python -m app.scripts.set_tool_icons --apply    uploads the files and saves
  python -m app.scripts.set_tool_icons --missing  read-only: tools on live courses with no logo
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import sys
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus
from app.models.taxonomy import Tool, ToolKind

FOLDER = Path(__file__).parent / "data" / "tool_icons"
CONTENT_TYPES = {".svg": "image/svg+xml", ".png": "image/png"}


def load_manifest(folder: Path = FOLDER) -> dict:
    manifest = json.loads((folder / "manifest.json").read_text())
    for entry in manifest["icons"]:
        if ("file" in entry) == ("url" in entry):
            raise SystemExit(f"{entry['name']}: give exactly one of file or url")
        if "file" in entry:
            path = folder / "files" / entry["file"]
            if not path.exists() or path.suffix not in CONTENT_TYPES:
                raise SystemExit(f"{entry['name']}: missing or unsupported file {entry['file']}")
        elif not entry["url"].startswith("https://"):
            raise SystemExit(f"{entry['name']}: url must be https")
        ToolKind(entry["kind"])
    return manifest


class Ambiguous(Exception):
    pass


async def _find_tool(db, name: str, kind: ToolKind) -> Tool | None:
    """The tool with this name (any case) and kind. Names aren't unique in the
    table, so two matches are an error for that entry, never a guess."""
    found = list(await db.scalars(select(Tool).where(func.lower(Tool.name) == name.lower(), Tool.kind == kind)))
    if len(found) > 1:
        raise Ambiguous(", ".join(t.slug for t in found))
    return found[0] if found else None


def _digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:10]


def _upload(tool: Tool, path: Path) -> str:
    from app.services.storage import upload_bytes

    return upload_bytes(f"tool-icons/{tool.slug}-{_digest(path)}{path.suffix}", path.read_bytes(), CONTENT_TYPES[path.suffix])


async def run(apply: bool, folder: Path = FOLDER, upload=_upload) -> dict[str, int]:
    manifest = load_manifest(folder)
    counts = {"set": 0, "replaced": 0, "kept": 0, "not_found": 0, "ambiguous": 0, "linked": 0, "already_linked": 0,
              "link_missing": 0}
    async with AsyncSessionLocal() as db:
        for entry in manifest["icons"]:
            try:
                tool = await _find_tool(db, entry["name"], ToolKind(entry["kind"]))
            except Ambiguous as many:
                counts["ambiguous"] += 1
                print(f"AMBIGUOUS {entry['kind']} {entry['name']}: {many} (skipped; rename one in Admin -> Tools)")
                continue
            if tool is None:
                counts["not_found"] += 1
                print(f"NOT FOUND {entry['kind']} {entry['name']}")
                continue
            target = (
                f"-{_digest(folder / 'files' / entry['file'])}{Path(entry['file']).suffix}" if "file" in entry else entry["url"]
            )
            if tool.icon_url and (not entry.get("replace") or tool.icon_url.endswith(target)):
                counts["kept"] += 1
                print(f"kept      {tool.name}: already has a logo")
                continue
            what = "replaced" if tool.icon_url else "set"
            source = entry.get("file") or entry["url"]
            if apply:
                if "file" in entry:
                    tool.icon_url = await asyncio.to_thread(upload, tool, folder / "files" / entry["file"])
                else:
                    tool.icon_url = entry["url"]
            counts[what] += 1
            print(f"{what:9} {tool.name} <- {source}")

        for slug, names in manifest.get("course_tools", {}).items():
            course = await db.scalar(select(Course).where(Course.slug == slug).options(selectinload(Course.tools)))
            if course is None:
                counts["link_missing"] += 1
                print(f"NOT FOUND course {slug}")
                continue
            have = {t.id for t in course.tools}
            for name in names:
                try:
                    tool = await _find_tool(db, name, ToolKind.TOOL)
                except Ambiguous as many:
                    counts["link_missing"] += 1
                    print(f"AMBIGUOUS tool {name} (for {slug}): {many}")
                    continue
                if tool is None:
                    counts["link_missing"] += 1
                    print(f"NOT FOUND tool {name} (for {slug})")
                elif tool.id in have:
                    counts["already_linked"] += 1
                else:
                    if apply:
                        course.tools.append(tool)
                    have.add(tool.id)
                    counts["linked"] += 1
                    print(f"link      {slug} + {tool.name}")

        if apply:
            await db.commit()
        else:
            await db.rollback()
    print(("APPLIED " if apply else "DRY RUN (nothing saved; add --apply) ") + json.dumps(counts))
    return counts


async def list_missing() -> None:
    async with AsyncSessionLocal() as db:
        courses = list(await db.scalars(
            select(Course).where(Course.status != CourseStatus.ARCHIVED).options(selectinload(Course.tools))
        ))
    missing: dict[str, list[str]] = {}
    for course in courses:
        for tool in course.tools:
            if not tool.icon_url:
                missing.setdefault(f"{tool.kind.value} {tool.name}", []).append(course.slug)
    print(f"{len(missing)} tools on live courses have no logo")
    for name, slugs in sorted(missing.items()):
        print(f"  {name}: {', '.join(sorted(slugs))}")


async def main() -> None:
    args = sys.argv[1:]
    if "--missing" in args:
        await list_missing()
        return
    await run(apply="--apply" in args)


if __name__ == "__main__":
    asyncio.run(main())
