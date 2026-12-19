"""End-to-end tests for the AI course studio inside the course editor
(Phase 8b, docs/course-studio.md "Course editor integration (8b)") against
Postgres: Write with AI on an empty lesson, Improve → proposal → Keep /
Discard, Make video with rendering on and off, one item per lesson, Fill
empty lessons, Add section with AI on a published course, and admin-only
access. The AI provider and GitHub are faked (FakeAI from
test_course_studio_db); nothing leaves the machine.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5439/lms_test \\
        .venv/bin/python -m pytest tests/test_course_ai_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import json
import os
import uuid

import pytest

from tests.test_course_studio_db import (  # noqa: F401
    BODY_MD,
    _cleanup,
    _drain,
    _script,
    _setup,
    env,
    run,
)

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

BASE = "/api/admin/course-studio"
LONG_TEXT = (
    "<h2>Why caches matter</h2><p>"
    + "A resolver keeps answers for a while so the next lookup is fast and cheap. " * 6
    + "</p><ul><li>TTL decides how long</li><li>Stale answers can happen</li></ul>"
)
IMPROVED = (
    "## Why caches matter\n\nA resolver keeps answers for a while, so the next lookup is fast.\n\n"
    + "The time to live on each record says how long an answer may be reused before asking again. " * 3
    + "\n\n<script>alert(1)</script>\n\n- TTL decides how long\n- Stale answers can happen\n"
)
SECTION_OUTLINE = {
    "title": "ignored",
    "sections": [{"title": "Caching in depth", "items": [
        {"kind": "lesson", "title": "Negative caching", "goals": ["Explain NXDOMAIN caching"], "minutes": 4},
        {"kind": "lesson", "title": "Cache poisoning", "goals": ["Spot a poisoned cache"], "minutes": 4},
    ]}],
}


@pytest.fixture
def ai(env, monkeypatch):  # noqa: F811
    """FakeAI plus the 8b prompts: script from text, improve, section outline."""
    from app.services import ai_providers
    from app.services.ai_providers import Completion
    from app.services.course_studio.prompts import IMPROVE_NOTES_MARK

    fake = env
    fake.section_outline = SECTION_OUTLINE

    async def complete_with(cfg, system, user, **kw):
        if "turning a written lesson" in system:
            step = "script_from_text"
        elif "improving a written lesson" in system:
            step = "improve"
        elif "Plan one new section" in system:
            step = "section_outline"
        else:
            return await fake(cfg, system, user, **kw)
        assert kw.get("max_retries") == 0
        if getattr(fake, "before_reply", None):
            await fake.before_reply()
        title = next((ln.split(": ", 1)[1] for ln in user.splitlines() if ln.startswith("This lesson: ")), "")
        fake.calls.append({"step": step, "model": kw.get("model"), "user": user, "title": title})
        text = {
            "script_from_text": lambda: json.dumps(_script(title or "Lesson")),
            "improve": lambda: f"{IMPROVED}\n{IMPROVE_NOTES_MARK}\n- Tightened the opening",
            "section_outline": lambda: json.dumps(fake.section_outline),
        }[step]()
        return Completion(text, "end", 2000, 1000, 500)

    monkeypatch.setattr(ai_providers, "complete_with", complete_with)
    return fake


async def _course(db, admin, status):
    """A course with two sections: Basics (empty, full, near-empty lessons)
    and Video (a video lesson with no text)."""
    from app.models.course import (
        Course,
        Lesson,
        LessonType,
        Section,
        SectionLesson,
        VideoProvider,
    )

    course = Course(
        title=f"DNS for Admins {uuid.uuid4().hex[:6]}", slug=f"dns-ai-{uuid.uuid4().hex[:10]}", status=status,
        instructor_id=admin.id, highlights=[], includes=[],
    )
    db.add(course)
    await db.flush()
    basics = Section(course_id=course.id, title="Basics", order=0)
    video = Section(course_id=course.id, title="Video", order=1)
    db.add_all([basics, video])
    await db.flush()
    lessons = [
        Lesson(instructor_id=admin.id, title="What DNS is", type=LessonType.TEXT, body_content=None),
        Lesson(instructor_id=admin.id, title="Caching", type=LessonType.TEXT, body_content=LONG_TEXT),
        Lesson(instructor_id=admin.id, title="Records", type=LessonType.TEXT, body_content="<p>TBD</p>"),
        Lesson(instructor_id=admin.id, title="Walkthrough", type=LessonType.VIDEO, video_provider=VideoProvider.YOUTUBE,
               video_url="https://www.youtube.com/watch?v=abc"),
    ]
    db.add_all(lessons)
    await db.flush()
    for i, ls in enumerate(lessons[:3]):
        db.add(SectionLesson(section_id=basics.id, lesson_id=ls.id, order=i * 2))
    db.add(SectionLesson(section_id=video.id, lesson_id=lessons[3].id, order=0))
    await db.commit()
    return course, lessons


async def _instructor(db):
    from app.core.security import create_token
    from app.models.user import Role, User

    user = User(name="Teacher", email=f"cs-teach-{uuid.uuid4().hex[:8]}@example.com", role=Role.INSTRUCTOR, phone_number="+910000000001")
    db.add(user)
    await db.commit()
    return user.id, {"Authorization": f"Bearer {create_token(user.id, user.role.value, 'access', has_phone=True)}"}


def test_fill_improve_video_and_fill_empty(ai):
    fake = ai

    async def scenario():
        import httpx2 as httpx
        from sqlalchemy import delete, select

        from app.core.crypto import encrypt_secret
        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.course import CourseStatus, SectionQuiz
        from app.models.course_studio import CourseGenItem, CourseGenJob
        from app.models.user import User
        from app.services.course_studio.html import markdown_to_html
        from app.services.course_studio.settings import get_studio_settings

        async with AsyncSessionLocal() as db:
            admin, auth = await _setup(db)
            teacher = None
            try:
                course, (empty, full, near_empty, _video) = await _course(db, admin, CourseStatus.PUBLISHED)
                teacher, teacher_auth = await _instructor(db)
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    c = f"{BASE}/courses/{course.id}"

                    def lesson_url(ls):
                        return f"{c}/lessons/{ls.id}/ai"

                    # Admin only: an instructor gets 403 everywhere.
                    assert (await client.get(f"{c}/ai", headers=teacher_auth)).status_code == 403
                    r = await client.post(lesson_url(empty), headers=teacher_auth, json={"action": "write"})
                    assert r.status_code == 403
                    assert (await client.post(f"{c}/ai/fill-empty", headers=teacher_auth)).status_code == 403
                    r = await client.post(f"{c}/ai/sections", headers=teacher_auth, json={"brief": "More", "lessons": 2})
                    assert r.status_code == 403

                    state = (await client.get(f"{c}/ai", headers=auth)).json()
                    assert state["enabled"] is True and state["render_enabled"] is False
                    assert state["lessons"] == {} and state["section_jobs"] == []
                    assert state["empty_lesson_ids"] == [str(empty.id), str(near_empty.id)]
                    est = state["estimate_inr"]
                    assert est["fill_per_lesson"] > 0 and est["video_per_lesson"] > 0 and est["improve_per_lesson"] > 0
                    assert est["fill_per_lesson"] > est["improve_per_lesson"]

                    # Write with AI is for empty lessons; a lesson from another course is 404.
                    r = await client.post(lesson_url(full), headers=auth, json={"action": "write"})
                    assert r.status_code == 409 and "Improve" in r.json()["detail"]
                    r = await client.post(f"{c}/lessons/{uuid.uuid4()}/ai", headers=auth, json={"action": "write"})
                    assert r.status_code == 404
                    r = await client.post(lesson_url(empty), headers=auth, json={"action": "improve"})
                    assert r.status_code == 409 and "no text" in r.json()["detail"]

                    # Fill an empty lesson.
                    r = await client.post(lesson_url(empty), headers=auth, json={"action": "write"})
                    assert r.status_code == 200, r.text
                    first = r.json()
                    assert (first["mode"], first["status"], first["step"]) == ("fill", "queued", "script")
                    editor_job = await db.get(CourseGenJob, uuid.UUID(first["job_id"]))
                    assert editor_job.kind == "editor" and editor_job.status == "building"
                    # The same action again keeps the queued item; another mode is refused.
                    r = await client.post(lesson_url(empty), headers=auth, json={"action": "write"})
                    assert r.status_code == 200 and r.json()["item_id"] == first["item_id"]
                    r = await client.post(lesson_url(empty), headers=auth, json={"action": "video"})
                    assert r.status_code == 409 and "already queued" in r.json()["detail"]
                    # Running: refused.
                    item = await db.get(CourseGenItem, uuid.UUID(first["item_id"]))
                    item.status = "running"
                    await db.commit()
                    r = await client.post(lesson_url(empty), headers=auth, json={"action": "write"})
                    assert r.status_code == 409 and "right now" in r.json()["detail"]
                    item.status = "queued"
                    await db.commit()
                    state = (await client.get(f"{c}/ai", headers=auth)).json()
                    assert state["active"]["job_ids"] == [first["job_id"]] and state["active"]["items_total"] == 1

                    await _drain()
                    assert not fake.errors, fake.errors
                    await db.refresh(empty)
                    assert empty.body_content == markdown_to_html(BODY_MD.strip())
                    await db.refresh(item)
                    assert item.status == "done" and item.mode == "fill" and item.quiz_id
                    assert await db.scalar(select(SectionQuiz.id).where(SectionQuiz.quiz_id == item.quiz_id))
                    script_call = next(x for x in fake.calls if x["step"] == "script")
                    assert f"Course: {course.title}" in script_call["user"] and "Section: Basics" in script_call["user"]
                    assert "Caching" in script_call["user"]  # a later lesson's title
                    assert (await client.get(f"{c}/ai", headers=auth)).json()["active"]["job_ids"] == []

                    # Improve the now-written lesson: the same item, a proposal only.
                    before = empty.body_content
                    r = await client.post(lesson_url(empty), headers=auth, json={"action": "improve", "feedback": "Shorter please"})
                    assert r.status_code == 200 and r.json()["item_id"] == first["item_id"] and r.json()["mode"] == "improve"
                    await _drain()
                    call = fake.calls[-1]
                    assert call["step"] == "improve" and "Shorter please" in call["user"] and "Key points" in call["user"]
                    assert "<h2>" not in call["user"]  # plain text, not HTML
                    lai = (await client.get(f"{c}/ai", headers=auth)).json()["lessons"][str(empty.id)]
                    assert lai["has_proposal"] is True and lai["status"] == "done"
                    await db.refresh(empty)
                    assert empty.body_content == before  # nothing changes until Keep
                    p = (await client.get(f"{lesson_url(empty)}/proposal", headers=auth)).json()
                    assert "<h2>Why caches matter</h2>" in p["html"] and p["current_html"] == before
                    assert p["notes"] == "- Tightened the opening" and "<script>" not in p["html"]
                    # The current text is sanitised too (instructor HTML isn't cleaned on save).
                    empty.body_content = before + '<details open ontoggle="alert(1)"><summary>x</summary></details><script>x()</script>'
                    await db.commit()
                    cur = (await client.get(f"{lesson_url(empty)}/proposal", headers=auth)).json()["current_html"]
                    assert "ontoggle" not in cur and "<script" not in cur and "Key points" in cur
                    empty.body_content = before
                    await db.commit()

                    # Keep writes sanitised HTML.
                    r = await client.post(f"{lesson_url(empty)}/proposal/keep", headers=auth)
                    assert r.status_code == 200 and r.json()["has_proposal"] is False
                    await db.refresh(empty)
                    assert empty.body_content == markdown_to_html(IMPROVED.strip())
                    assert "<script>" not in empty.body_content and "&lt;script&gt;" in empty.body_content
                    assert (await client.get(f"{lesson_url(empty)}/proposal", headers=auth)).status_code == 404

                    # Discard leaves the lesson as it was.
                    kept = empty.body_content
                    await client.post(lesson_url(empty), headers=auth, json={"action": "improve"})
                    await _drain()
                    r = await client.post(f"{lesson_url(empty)}/proposal/discard", headers=auth)
                    assert r.status_code == 200 and r.json()["has_proposal"] is False
                    await db.refresh(empty)
                    assert empty.body_content == kept
                    assert (await client.post(f"{lesson_url(empty)}/proposal/keep", headers=auth)).status_code == 404

                    # Make video, rendering off: script from the text, review, scene plan; text and quiz untouched.
                    n = len(fake.calls)
                    r = await client.post(lesson_url(full), headers=auth, json={"action": "video"})
                    assert r.status_code == 200 and r.json()["step"] == "script_from_text"
                    vid = r.json()
                    await _drain()
                    assert [x["step"] for x in fake.calls[n:]] == ["script_from_text", "review_fix", "scene_plan"]
                    assert "A resolver keeps answers" in fake.calls[n]["user"] and "<p>" not in fake.calls[n]["user"]
                    vitem = await db.get(CourseGenItem, uuid.UUID(vid["item_id"]))
                    await db.refresh(vitem)
                    assert vitem.status == "done" and vitem.render_status == "none" and "switched off" in vitem.render_error
                    assert vitem.script and vitem.scene_plan and vitem.quiz_id is None and vitem.body_md is None
                    await db.refresh(full)
                    assert full.body_content == LONG_TEXT

                    # Rendering on: the render step dispatches (faked GitHub).
                    s = await get_studio_settings(db)
                    s.render_enabled = True
                    s.encrypted_github_token = encrypt_secret("github_pat_test")
                    s.encrypted_render_secret = encrypt_secret("x" * 64)
                    await db.commit()
                    assert (await client.get(f"{c}/ai", headers=auth)).json()["render_enabled"] is True
                    r = await client.post(lesson_url(full), headers=auth, json={"action": "video"})
                    assert r.status_code == 200 and r.json()["item_id"] == vid["item_id"]
                    await _drain()
                    await db.refresh(vitem)
                    assert vitem.render_status == "queued" and str(vitem.render_id) in fake.dispatched
                    await db.refresh(full)
                    assert full.body_content == LONG_TEXT
                    r = await client.post(lesson_url(full), headers=auth, json={"action": "video"})
                    assert r.status_code == 409 and "being rendered" in r.json()["detail"]

                    # Fill empty lessons: only the near-empty one is left (the video lesson isn't empty).
                    r = await client.post(f"{c}/ai/fill-empty", headers=auth)
                    assert r.json() == {"queued": 1, "lesson_ids": [str(near_empty.id)], "remaining": 0}
                    assert (await client.post(f"{c}/ai/fill-empty", headers=auth)).json()["queued"] == 0
                    state = (await client.get(f"{c}/ai", headers=auth)).json()
                    assert state["lessons"][str(near_empty.id)]["status"] == "queued"
                    assert state["active"]["items_total"] == 1  # only this batch of the editor job
                    await _drain()
                    script_call = [x for x in fake.calls if x["step"] == "script"][-1]
                    assert "TBD" in script_call["user"]  # the lesson's short notes are a starting point
                    await db.refresh(near_empty)
                    assert near_empty.body_content == markdown_to_html(BODY_MD.strip())
                    assert (await client.get(f"{c}/ai", headers=auth)).json()["empty_lesson_ids"] == []
                    # One item per lesson.
                    items = list(await db.scalars(select(CourseGenItem).where(CourseGenItem.lesson_id.is_not(None))))
                    assert len(items) == len({i.lesson_id for i in items}) == 3

                    # Switched off: actions are refused.
                    s.enabled = False
                    await db.commit()
                    r = await client.post(lesson_url(full), headers=auth, json={"action": "improve"})
                    assert r.status_code == 409 and "switched off" in r.json()["detail"]
            finally:
                if teacher is not None:
                    await db.rollback()
                    await db.execute(delete(User).where(User.id == teacher))
                    await db.commit()
                await _cleanup(db, admin)

    run(scenario)


def test_section_job_on_published_course(ai):
    fake = ai

    async def scenario():
        import httpx2 as httpx
        from sqlalchemy import func, select

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.course import CourseStatus, Lesson, Section, SectionLesson
        from app.models.course_studio import CourseGenItem, CourseGenJob
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, auth = await _setup(db)
            try:
                course, _lessons = await _course(db, admin, CourseStatus.PUBLISHED)
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    c = f"{BASE}/courses/{course.id}"
                    r = await client.post(f"{c}/ai/sections", headers=auth, json={"brief": "x", "lessons": 2})
                    assert r.status_code == 422
                    r = await client.post(f"{c}/ai/sections", headers=auth, json={"brief": "Caching", "lessons": 1})
                    assert r.status_code == 422
                    r = await client.post(
                        f"{c}/ai/sections", headers=auth,
                        json={"brief": "Go deeper into DNS caching", "lessons": 2, "include_lab": False, "minutes": 4},
                    )
                    assert r.status_code == 201, r.text
                    job = r.json()
                    assert job["kind"] == "section" and job["status"] == "outlining" and job["course_id"] == str(course.id)
                    jobs = (await client.get(f"{BASE}/jobs", headers=auth)).json()
                    assert jobs[0]["kind"] == "section"

                    # Outline: one section, given the existing titles.
                    assert await run_once()
                    call = fake.calls[-1]
                    assert call["step"] == "section_outline" and "Walkthrough" in call["user"] and "Basics" in call["user"]
                    assert "Go deeper into DNS caching" in call["user"] and "Lessons only" in call["user"]
                    job = (await client.get(f"{BASE}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "outline_ready" and job["outline"]["title"] == course.title
                    state = (await client.get(f"{c}/ai", headers=auth)).json()
                    assert [j["id"] for j in state["section_jobs"]] == [job["id"]]
                    assert state["section_jobs"][0]["brief"] == "Go deeper into DNS caching"

                    two = {**job["outline"], "sections": job["outline"]["sections"] * 2}
                    r = await client.put(f"{BASE}/jobs/{job['id']}/outline", headers=auth, json={"outline": two})
                    assert r.status_code == 422 and "exactly one section" in r.json()["detail"]

                    # Approve on a PUBLISHED course: nothing is created yet.
                    sections_before = await db.scalar(select(func.count()).select_from(Section).where(Section.course_id == course.id))
                    r = await client.post(f"{BASE}/jobs/{job['id']}/approve", headers=auth)
                    assert r.status_code == 200, r.text
                    job = r.json()
                    assert job["status"] == "building" and all(i["lesson_id"] is None for i in job["items"])
                    assert await db.scalar(select(func.count()).select_from(Section).where(Section.course_id == course.id)) == sections_before

                    # Run until the first lesson is written: the section and that lesson only.
                    first_id = uuid.UUID(job["items"][0]["id"])
                    for _ in range(20):
                        item = await db.get(CourseGenItem, first_id)
                        await db.refresh(item)
                        if item.status == "done":
                            break
                        assert item.lesson_id is None
                        assert await db.scalar(select(func.count()).select_from(Section).where(Section.course_id == course.id)) == sections_before
                        assert await run_once()
                    row = await db.get(CourseGenJob, uuid.UUID(job["id"]))
                    await db.refresh(row)
                    new_section = await db.get(Section, row.section_id)
                    assert new_section.title == "Caching in depth" and new_section.order == 2
                    links = list(await db.scalars(select(SectionLesson).where(SectionLesson.section_id == new_section.id)))
                    assert len(links) == 1
                    second = await db.get(CourseGenItem, uuid.UUID(job["items"][1]["id"]))
                    await db.refresh(second)
                    assert second.lesson_id is None
                    # The script prompt knew the course's existing lessons.
                    assert "What DNS is" in next(x for x in fake.calls if x["step"] == "script")["user"]

                    await _drain()
                    job = (await client.get(f"{BASE}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "done" and job["items_done"] == 2, job
                    rows = (
                        await db.execute(
                            select(Lesson.title, SectionLesson.order)
                            .join(SectionLesson, SectionLesson.lesson_id == Lesson.id)
                            .where(SectionLesson.section_id == new_section.id)
                            .order_by(SectionLesson.order)
                        )
                    ).all()
                    assert [(t, o) for t, o in rows] == [("Negative caching", 0), ("Cache poisoning", 2)]
                    lessons = list(await db.scalars(
                        select(Lesson).join(SectionLesson, SectionLesson.lesson_id == Lesson.id)
                        .where(SectionLesson.section_id == new_section.id)
                    ))
                    assert all(ls.body_content for ls in lessons)
                    assert await db.scalar(select(func.count()).select_from(Section).where(Section.course_id == course.id)) == sections_before + 1
                    state = (await client.get(f"{c}/ai", headers=auth)).json()
                    assert state["section_jobs"] == []
                    assert {str(ls.id) for ls in lessons} <= set(state["lessons"])
                    assert not fake.errors, fake.errors
            finally:
                await _cleanup(db, admin)

    run(scenario)


def test_html_text_and_empty_rules():
    from app.models.course import Lesson, LessonType
    from app.services.course_studio.html import html_to_text
    from app.services.course_studio.pipeline import (
        improve_problem,
        lesson_is_empty,
        unwrap_fence,
    )

    from sqlalchemy.orm.attributes import set_committed_value

    def lesson(body):
        # As stored before P10-01 (the model validator would clean it on write).
        item = Lesson(title="t", type=LessonType.TEXT)
        set_committed_value(item, "body_content", body)
        return item

    assert lesson_is_empty(lesson(None)) and lesson_is_empty(lesson("<p>TBD</p>"))
    for body in ('<p><img src="a.png"></p>', '<iframe src="https://x"></iframe>', "<video src=x></video>",
                 "<pre><code>ls</code></pre>", "<table><tr><td>a</td></tr></table>", '<embed src="x">'):
        assert not lesson_is_empty(lesson(body)), body
    # Links keep their URL; code keeps its fence and indentation.
    text = html_to_text('<p>See <a href="https://x.io/a?b=1&amp;c=2">the <b>docs</b></a>.</p><pre><code>if x:\n    y()</code></pre>')
    assert "[the docs](https://x.io/a?b=1&c=2)" in text and "```\nif x:\n    y()\n```" in text
    # Improve refuses what it would lose.
    assert "images" in improve_problem(lesson("<p>" + "word " * 100 + '</p><img src="a.png">'))
    assert "longer than" in improve_problem(lesson("<p>" + "word " * 6001 + "</p>"))
    assert improve_problem(lesson("<p>" + "word " * 100 + "</p>")) is None
    # Only a fence around the WHOLE reply is removed.
    assert unwrap_fence("```markdown\n## A\ntext\n```") == "## A\ntext"
    both = "```bash\nls\n```\nmiddle\n```bash\npwd\n```"
    assert unwrap_fence(both) == both


def test_review_fixes(ai):
    """Running items, stale step results, fill racing an edit, cancelled
    editor jobs, admin pause, fill-empty limit and quiz order."""
    fake = ai

    async def scenario():
        import httpx2 as httpx
        from sqlalchemy import select, update

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.course import (
            CourseStatus,
            Lesson,
            LessonType,
            SectionLesson,
            SectionQuiz,
        )
        from app.models.course_studio import CourseGenItem, CourseGenJob
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, auth = await _setup(db)
            try:
                course, (empty, full, near_empty, _video) = await _course(db, admin, CourseStatus.DRAFT)
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    c = f"{BASE}/courses/{course.id}"

                    def url(ls):
                        return f"{c}/lessons/{ls.id}/ai"

                    async def item_of(r):
                        it = await db.get(CourseGenItem, uuid.UUID(r.json()["item_id"]))
                        await db.refresh(it)
                        return it

                    # (8) fill-empty: limit and remaining; bad limits are refused.
                    for bad in (0, 101):
                        assert (await client.post(f"{c}/ai/fill-empty", headers=auth, json={"limit": bad})).status_code == 422
                    r = await client.post(f"{c}/ai/fill-empty", headers=auth, json={"limit": 1})
                    assert r.json() == {"queued": 1, "lesson_ids": [str(empty.id)], "remaining": 1}
                    r = await client.post(f"{c}/ai/fill-empty", headers=auth)
                    assert r.json() == {"queued": 1, "lesson_ids": [str(near_empty.id)], "remaining": 0}

                    # (3) Fill on a lesson someone writes before the first step: fails, nothing overwritten.
                    written = "<p>" + "Hand written text about names. " * 10 + "</p>"
                    near_empty.body_content = written
                    await db.commit()
                    n = len(fake.calls)
                    await _drain()
                    it2 = await item_of(await client.post(url(near_empty), headers=auth, json={"action": "improve"}))
                    # ...the improve above reused the failed fill item.
                    rows = list(await db.scalars(select(CourseGenItem).where(CourseGenItem.lesson_id == near_empty.id)))
                    assert len(rows) == 1 and rows[0].id == it2.id
                    assert not [x for x in fake.calls[n:] if x["step"] == "script" and x["title"] == "Records"]
                    await db.refresh(near_empty)
                    assert near_empty.body_content == written
                    await _drain()

                    # (3) ...and at the write step.
                    second = Lesson(instructor_id=admin.id, title="Zones", type=LessonType.TEXT, body_content=None)
                    db.add(second)
                    await db.flush()
                    link = await db.scalar(select(SectionLesson).where(SectionLesson.lesson_id == empty.id))
                    db.add(SectionLesson(section_id=link.section_id, lesson_id=second.id, order=10))
                    await db.commit()
                    it = await item_of(await client.post(url(second), headers=auth, json={"action": "write"}))
                    for _ in range(10):
                        await db.refresh(it)
                        if it.step == "write":
                            break
                        assert await run_once()
                    second.body_content = written
                    await db.commit()
                    await _drain()
                    await db.refresh(it)
                    await db.refresh(second)
                    assert it.status == "failed" and "has content now" in it.error and second.body_content == written

                    # (10) A quiz written right after a lesson doesn't tie with the next item: it moves down.
                    glue = Lesson(instructor_id=admin.id, title="Glue records", type=LessonType.TEXT, body_content=None)
                    tail = Lesson(instructor_id=admin.id, title="Tail", type=LessonType.TEXT, body_content=written)
                    db.add_all([glue, tail])
                    await db.flush()
                    db.add(SectionLesson(section_id=link.section_id, lesson_id=glue.id, order=11))
                    db.add(SectionLesson(section_id=link.section_id, lesson_id=tail.id, order=12))
                    # A lab shares the order space: it must move down too.
                    from app.models.lab import CourseLabAttachment, Lab

                    lab = Lab(instructor_id=admin.id, title="DNS lab")
                    db.add(lab)
                    await db.flush()
                    lab_link = CourseLabAttachment(course_id=course.id, section_id=link.section_id, lab_id=lab.id, order=13)
                    db.add(lab_link)
                    await db.commit()
                    gitem = await item_of(await client.post(url(glue), headers=auth, json={"action": "write"}))
                    await _drain()
                    await db.refresh(gitem)
                    assert gitem.status == "done" and gitem.quiz_id
                    q = await db.scalar(select(SectionQuiz).where(SectionQuiz.quiz_id == gitem.quiz_id))
                    tail_link = await db.scalar(select(SectionLesson).where(SectionLesson.lesson_id == tail.id))
                    await db.refresh(tail_link)
                    await db.refresh(lab_link)
                    assert q.order == 12 and tail_link.order == 13 and lab_link.order == 14
                    orders = [o for (o,) in (await db.execute(
                        select(SectionLesson.order).where(SectionLesson.section_id == link.section_id)
                    )).all()] + [o for (o,) in (await db.execute(
                        select(SectionQuiz.order).where(SectionQuiz.section_id == link.section_id)
                    )).all()]
                    assert len(orders) == len(set(orders))

                    # (1a) A running item is never reused, even in a cancelled job.
                    fitem = await item_of(await client.post(url(full), headers=auth, json={"action": "improve"}))
                    fitem.status = "running"
                    await db.commit()
                    await client.post(f"{BASE}/jobs/{fitem.job_id}/cancel", headers=auth)
                    r = await client.post(url(full), headers=auth, json={"action": "video"})
                    assert r.status_code == 409 and "right now" in r.json()["detail"]

                    # (6) A new action after the editor job is cancelled gets a fresh editor job; the
                    # cancelled job's other queued items stay stopped.
                    fitem.status = "queued"
                    await db.commit()
                    old_job = fitem.job_id
                    other = await db.scalar(select(CourseGenItem).where(CourseGenItem.lesson_id == empty.id))
                    await db.execute(update(CourseGenItem).where(CourseGenItem.id == other.id).values(status="queued", job_id=old_job))
                    await db.commit()
                    r = await client.post(url(full), headers=auth, json={"action": "improve"})
                    assert r.status_code == 200 and r.json()["job_id"] != str(old_job)
                    assert (await db.get(CourseGenJob, old_job)).status == "cancelled"
                    await _drain()
                    await db.refresh(other)
                    assert other.status == "queued" and other.job_id == old_job  # not revived
                    # ...and the editor reports it as stopped, so the lesson isn't locked.
                    lessons = (await client.get(f"{c}/ai", headers=auth)).json()["lessons"]
                    assert lessons[str(empty.id)]["status"] == "stopped" and lessons[str(empty.id)]["kind"] == "lesson"
                    new_job = uuid.UUID(r.json()["job_id"])

                    # (11) Paused by an admin: new actions are refused.
                    await db.execute(update(CourseGenJob).where(CourseGenJob.id == new_job).values(
                        status="paused", pause_kind="admin", pause_reason="Paused by an admin", resume_status="building"))
                    await db.commit()
                    r = await client.post(url(full), headers=auth, json={"action": "video"})
                    assert r.status_code == 409 and "paused" in r.json()["detail"]
                    assert (await client.post(f"{c}/ai/fill-empty", headers=auth)).status_code == 409
                    assert (await client.get(f"{c}/ai", headers=auth)).json()["lessons"][str(full.id)]["paused"] == "admin"
                    await client.post(f"{BASE}/jobs/{new_job}/resume", headers=auth)

                    # (1b) The item changed while its step's AI call ran: the result is thrown away.
                    vitem = await item_of(await client.post(url(full), headers=auth, json={"action": "video"}))

                    async def change_midway():
                        async with AsyncSessionLocal() as other_db:
                            await other_db.execute(update(CourseGenItem).where(CourseGenItem.id == vitem.id).values(
                                mode="improve", step="improve", status="queued"))
                            await other_db.commit()

                    fake.before_reply = change_midway
                    assert await run_once()
                    fake.before_reply = None
                    await db.refresh(vitem)
                    assert (vitem.mode, vitem.step, vitem.status, vitem.script) == ("improve", "improve", "queued", None)

                    # (1c) A step that doesn't belong to the mode fails the item (no exception, no AI call).
                    await db.execute(update(CourseGenItem).where(CourseGenItem.id == vitem.id).values(mode="video", step="quiz"))
                    await db.commit()
                    n = len(fake.calls)
                    assert await run_once()
                    await db.refresh(vitem)
                    assert vitem.status == "failed" and "doesn't belong" in vitem.error and len(fake.calls) == n
                    assert not fake.errors, fake.errors
            finally:
                await _cleanup(db, admin)

    run(scenario)
