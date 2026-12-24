"""UI-02: the background sweep measures new and changed tool logos, whoever changed them."""

import os
import uuid

import pytest

from tests.test_course_studio_db import run

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def test_sweep_measures_new_and_changed_logos(monkeypatch):
    from app.services import icon_tone

    seen: list[str] = []

    async def fake(url: str, *args):
        seen.append(url)
        return "dark" if "black" in url else "ok"

    monkeypatch.setattr(icon_tone, "classify_icon_url", fake)

    async def go():
        from sqlalchemy import delete, update

        from app.database import AsyncSessionLocal
        from app.models.taxonomy import Tool, ToolKind

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            black = Tool(name=f"B{tag}", slug=f"b-{tag}", kind=ToolKind.TOOL, icon_url=f"https://x/{tag}/black.svg")
            blue = Tool(name=f"C{tag}", slug=f"c-{tag}", kind=ToolKind.TOOL, icon_url=f"https://x/{tag}/blue.svg")
            none = Tool(name=f"N{tag}", slug=f"n-{tag}", kind=ToolKind.TOOL, icon_url=None)
            db.add_all([black, blue, none])
            await db.commit()
            ids = [black.id, blue.id, none.id]

        try:
            async with AsyncSessionLocal() as db:
                await icon_tone.classify_pending_tools(db, limit=1000)
            async with AsyncSessionLocal() as db:
                b, c, n = [await db.get(Tool, i) for i in ids]
                assert (b.icon_tone, b.current_icon_tone) == ("dark", "dark")
                assert c.current_icon_tone == "ok"
                assert n.icon_tone is None
                # A script swaps the logo with plain SQL: the old tone is no longer served,
                # and the next sweep measures the new file.
                await db.execute(update(Tool).where(Tool.id == c.id).values(icon_url=f"https://x/{tag}/black2.svg"))
                await db.commit()
            async with AsyncSessionLocal() as db:
                c = await db.get(Tool, ids[1])
                assert c.current_icon_tone is None
                seen.clear()
                await icon_tone.classify_pending_tools(db, limit=1000)
                assert f"https://x/{tag}/black2.svg" in seen
                assert f"https://x/{tag}/black.svg" not in seen  # unchanged logo not fetched again
            async with AsyncSessionLocal() as db:
                c = await db.get(Tool, ids[1])
                assert c.current_icon_tone == "dark"
        finally:
            async with AsyncSessionLocal() as db:
                await db.execute(delete(Tool).where(Tool.id.in_(ids)))
                await db.commit()

    run(go)
