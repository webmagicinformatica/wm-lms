"""TL-02: set_tool_icons dry run changes nothing; --apply sets logos on tools without one, keeps existing logos
unless "replace", and adds missing course-tool links once."""

import json
import os
import uuid
from decimal import Decimal

import pytest

from tests.test_course_studio_db import run

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def test_manifest_in_repo_is_valid():
    from app.scripts.set_tool_icons import load_manifest

    manifest = load_manifest()
    assert len(manifest["icons"]) > 100
    names = [e["name"].lower() for e in manifest["icons"]]
    assert len(names) == len(set(names))


def test_set_tool_icons_dry_run_then_apply(tmp_path):
    async def go():
        from sqlalchemy import delete, select
        from sqlalchemy.orm import selectinload

        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus
        from app.models.taxonomy import Tool, ToolKind, course_tools
        from app.models.user import Role, User
        from app.scripts.set_tool_icons import run as set_icons

        tag = uuid.uuid4().hex[:8]
        (tmp_path / "files").mkdir()
        (tmp_path / "files" / "a.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
        (tmp_path / "files" / "b.png").write_bytes(b"\x89PNG")
        manifest = {
            "icons": [
                {"name": f"Bare {tag}", "kind": "TOOL", "file": "a.svg"},
                {"name": f"HAS {tag}", "kind": "TOOL", "url": "https://cdn.example/new.svg"},
                {"name": f"Gear {tag}", "kind": "TOOL", "file": "b.png", "replace": True},
                {"name": f"Cert {tag}", "kind": "CERT", "url": "https://cdn.example/cert.svg"},
                {"name": f"Nowhere {tag}", "kind": "TOOL", "url": "https://cdn.example/x.svg"},
                {"name": f"Twin {tag}", "kind": "TOOL", "url": "https://cdn.example/twin.svg"},
            ],
            "course_tools": {f"tl-{tag}": [f"Bare {tag}", f"Has {tag}", f"Missing {tag}"]},
        }
        (tmp_path / "manifest.json").write_text(json.dumps(manifest))
        uploads = []

        def fake_upload(tool, path):
            from app.scripts.set_tool_icons import _digest

            uploads.append(path.name)
            return f"https://blob.example/tool-icons/{tool.slug}-{_digest(path)}{path.suffix}"

        async with AsyncSessionLocal() as db:
            admin = User(name="TL", email=f"tl-{tag}@example.com", role=Role.ADMIN)
            db.add(admin)
            await db.flush()
            bare = Tool(name=f"Bare {tag}", slug=f"bare-{tag}", kind=ToolKind.TOOL)
            has = Tool(name=f"Has {tag}", slug=f"has-{tag}", kind=ToolKind.TOOL, icon_url="https://old/has.svg")
            gear = Tool(name=f"Gear {tag}", slug=f"gear-{tag}", kind=ToolKind.TOOL, icon_url="https://old/gear.svg")
            cert = Tool(name=f"Cert {tag}", slug=f"cert-{tag}", kind=ToolKind.CERT)
            twins = [Tool(name=f"Twin {tag}", slug=f"twin-{tag}", kind=ToolKind.TOOL),
                     Tool(name=f"twin {tag}", slug=f"twin2-{tag}", kind=ToolKind.TOOL)]
            course = Course(title="TL", slug=f"tl-{tag}", status=CourseStatus.COMING_SOON, instructor_id=admin.id,
                            price=Decimal("0"), highlights=[], includes=[], who_this_is_for=[], prerequisites=[],
                            learning_outcomes=[])
            course.tools = [has]
            db.add_all([bare, has, gear, cert, course, *twins])
            await db.commit()
            ids = [bare.id, has.id, gear.id, cert.id]
            twin_ids = [t.id for t in twins]

        try:
            dry = await set_icons(apply=False, folder=tmp_path, upload=fake_upload)
            assert dry == {"set": 2, "replaced": 1, "kept": 1, "not_found": 1, "ambiguous": 1, "linked": 1,
                           "already_linked": 1, "link_missing": 1}
            assert uploads == []
            async with AsyncSessionLocal() as db:
                assert (await db.get(Tool, ids[0])).icon_url is None

            done = await set_icons(apply=True, folder=tmp_path, upload=fake_upload)
            assert done == dry
            assert sorted(uploads) == ["a.svg", "b.png"]
            async with AsyncSessionLocal() as db:
                b, h, g, c = [await db.get(Tool, i) for i in ids]
                assert b.icon_url.startswith(f"https://blob.example/tool-icons/bare-{tag}-") and b.icon_url.endswith(".svg")
                assert h.icon_url == "https://old/has.svg"  # kept
                assert g.icon_url.startswith(f"https://blob.example/tool-icons/gear-{tag}-")  # replaced
                assert c.icon_url == "https://cdn.example/cert.svg"
                assert [(await db.get(Tool, i)).icon_url for i in twin_ids] == [None, None]  # never guessed
                course = await db.scalar(select(Course).where(Course.slug == f"tl-{tag}").options(selectinload(Course.tools)))
                assert {t.name for t in course.tools} == {f"Bare {tag}", f"Has {tag}"}

            again = await set_icons(apply=True, folder=tmp_path, upload=fake_upload)
            # Re-running changes nothing: the replaced logo is already the file's (content-hashed) upload.
            assert again["set"] == 0 and again["replaced"] == 0 and again["linked"] == 0 and again["already_linked"] == 2
            assert sorted(uploads) == ["a.svg", "b.png"]
        finally:
            async with AsyncSessionLocal() as db:
                cid = await db.scalar(select(Course.id).where(Course.slug == f"tl-{tag}"))
                await db.execute(delete(course_tools).where(course_tools.c.course_id == cid))
                await db.execute(delete(Course).where(Course.id == cid))
                await db.execute(delete(Tool).where(Tool.id.in_(ids + twin_ids)))
                await db.execute(delete(User).where(User.email == f"tl-{tag}@example.com"))
                await db.commit()

    run(go)
