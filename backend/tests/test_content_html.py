"""P10-01: lesson, lab and course HTML is cleaned on every write (model validators) and the
backfill script cleans what was stored before. The DB part needs TEST_DATABASE_URL."""

import os
import sys
import uuid

import pytest

from app.core.rich_text import clean_content_html, clean_rich_html
from app.models.course import Course, Lesson
from app.models.lab import Lab

BAD = (
    '<h2 onclick="steal()">Intro</h2><script>alert(1)</script><iframe src="https://evil"></iframe>'
    '<p><span style="position:fixed;color:red">x</span></p><a href="javascript:alert(1)">bad</a>'
    '<img src="javascript:alert(1)" onerror="x()"><!-- note -->'
)


def test_cleaner_removes_unsafe_parts():
    out = clean_content_html(BAD)
    for bad in ("onclick", "<script", "<iframe", "javascript:", "onerror", "position", "<!--"):
        assert bad not in out
    assert "<h2>Intro</h2>" in out and 'style="color:red"' in out


def test_cleaner_keeps_lesson_formatting():
    good = (
        '<h2>Set up</h2><p>Run <code>git init</code>.</p><pre><code class="language-bash">ls -la</code></pre>'
        '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td style="text-align:center">1</td></tr></tbody></table>'
        '<img src="https://example.com/a.png" alt="diagram"><details><summary>Answer</summary><p>42</p></details>'
    )
    assert clean_content_html(good) == good
    assert clean_content_html(None) is None
    embed = '<iframe src="https://www.youtube-nocookie.com/embed/abc" title="Demo" allowfullscreen=""></iframe>'
    assert clean_content_html(embed) == embed
    for bad in (
        '<iframe src="https://evil.example/x"></iframe>',
        '<iframe srcdoc="x"></iframe>',
        '<iframe src="https://evil.com\\@www.youtube.com/embed/x"></iframe>',  # browsers load evil.com
        '<iframe src="https://user@www.youtube.com/embed/x"></iframe>',
        '<iframe src="https://www.youtube.com.evil.com/embed/x"></iframe>',
        '<iframe src="https://evil.example/x">fallback text</iframe>',
    ):
        assert clean_content_html(bad) == "", bad
    assert 'allow=' not in clean_content_html('<iframe src="https://player.vimeo.com/video/1" allow="camera"></iframe>')
    # Running it twice changes nothing (the backfill relies on this).
    assert clean_content_html(clean_content_html(BAD)) == clean_content_html(BAD)


def test_every_write_is_cleaned():
    lesson = Lesson(title="t", body_content=BAD)
    lab = Lab(title="t", description=BAD)
    course = Course(title="t", description=BAD)
    for value in (lesson.body_content, lab.description):
        assert value == clean_content_html(BAD)
    assert course.description == clean_rich_html(BAD)
    assert Course(title="t", description='<p>a</p><img src="https://x/y.png">').description == "<p>a</p>"
    lesson.body_content = "<p>ok</p><script>x</script>"
    assert lesson.body_content == "<p>ok</p>"


@pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")
def test_backfill_cleans_stored_rows(monkeypatch, capsys):
    from tests.test_course_studio_db import run

    async def body():
        from sqlalchemy import delete, update

        from app.database import AsyncSessionLocal
        from app.models.course import LessonType
        from app.models.user import Role, User
        from app.scripts import clean_content_html as script

        async with AsyncSessionLocal() as db:
            user = User(name="Clean", email=f"clean-{uuid.uuid4().hex[:8]}@example.com", role=Role.INSTRUCTOR)
            db.add(user)
            await db.flush()
            lesson = Lesson(title="Old lesson", type=LessonType.TEXT, instructor_id=user.id)
            lab = Lab(title="Old lab", instructor_id=user.id)
            db.add_all([lesson, lab])
            await db.flush()
            # Older rows, stored before the validators existed: written straight to the table.
            await db.execute(update(Lesson).where(Lesson.id == lesson.id).values(body_content=BAD))
            await db.execute(update(Lab).where(Lab.id == lab.id).values(description="<p>fine</p>"))
            await db.commit()
            ids = (lesson.id, lab.id, user.id)
        try:
            monkeypatch.setattr(sys, "argv", ["x"])
            await script.main()
            assert f"WOULD CLEAN lessons.body_content id={ids[0]}" in capsys.readouterr().out
            async with AsyncSessionLocal() as db:
                assert (await db.get(Lesson, ids[0])).body_content == BAD  # dry run saved nothing
            monkeypatch.setattr(sys, "argv", ["x", "--apply"])
            await script.main()
            out = capsys.readouterr().out
            assert f"labs.description id={ids[1]}" not in out  # already clean: untouched
            async with AsyncSessionLocal() as db:
                assert (await db.get(Lesson, ids[0])).body_content == clean_content_html(BAD)
        finally:
            async with AsyncSessionLocal() as db:
                await db.execute(delete(Lesson).where(Lesson.id == ids[0]))
                await db.execute(delete(Lab).where(Lab.id == ids[1]))
                await db.execute(delete(User).where(User.id == ids[2]))
                await db.commit()

    run(body)
