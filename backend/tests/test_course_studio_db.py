"""End-to-end tests for the AI course studio (Phase 8) against Postgres:
the admin API, the worker (outline → approve → every lesson/lab step →
written into the draft course), JSON retry and failure, the spend stop
pausing (and resuming) a job, and the renderer's signed API turning a lesson
into a VIDEO lesson. The AI provider, GitHub and Blob Storage are faked;
nothing leaves the machine.

Needs a disposable, migrated database (never the real one): these tests
clear the course studio tables.
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_scratch \\
        .venv/bin/python -m pytest tests/test_course_studio_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import asyncio
import base64
import json
import os
import time
import uuid
from datetime import UTC, datetime, timedelta

import pytest

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

FAKE_CONN = (
    "DefaultEndpointsProtocol=https;AccountName=studiotest;"
    f"AccountKey={base64.b64encode(b'k' * 32).decode()};EndpointSuffix=core.windows.net"
)


def _outline():
    return {
        "title": f"Networking Basics {uuid.uuid4().hex[:6]}", "subtitle": "From cables to clouds",
        "description": "A calm tour of how networks work.", "who_this_is_for": ["New engineers"],
        "prerequisites": ["None"], "learning_outcomes": ["Explain DNS"],
        "sections": [
            {"title": "Names and numbers", "items": [
                {"kind": "lesson", "title": "How DNS works", "goals": ["Explain resolution"], "minutes": 4},
                {"kind": "lesson", "title": "IP addresses", "goals": ["Read an address"], "minutes": 4},
            ]},
            {"title": "Hands on", "items": [{"kind": "lab", "title": "Query DNS yourself", "goals": ["Use dig"], "minutes": 20}]},
        ],
    }


def _script(title):
    return {
        "id": "x", "title": title, "subtitle": "",
        "lines": [
            {"id": f"l{i}", "scene": "s1" if i <= 4 else "s2", "emo": "calm",
             "text": "When you type a name the resolver asks a server for the address and keeps it in a cache for later use."}
            for i in range(1, 9)
        ],
    }


LAB_MD = "## Objective\nUse dig.\n\n## Steps\n1. Run `dig example.com`\n\n" + ("More detail on each step. " * 40)
BODY_MD = "## Key points\n- DNS maps names to addresses.\n\n## Common mistake\nForgetting caches.\n\n## Recap\n" + ("Text. " * 60)
QUIZ = {"questions": [
    {"prompt": f"Question {i}?", "options": ["A", "B", "C", "D"], "correct_index": i % 4, "explanation": "Because."}
    for i in range(4)
]}


class FakeAI:
    """Stands in for ai_providers.complete_with; replies by step."""

    def __init__(self):
        self.calls: list[dict] = []
        self.fail: dict[str, int] = {}  # step -> how many bad replies to give next
        self.always_bad: set[tuple[str, str]] = set()  # (step, text in the prompt)
        self.outline = _outline()
        self.timeouts = 0  # how many calls to time out next (maybe billed, no reply)

    def _step(self, system: str) -> str:
        for key, step in (
            ("lead curriculum designer", "outline"), ("narration script", "script"), ("senior editor", "review_fix"),
            ("motion designer", "scene_plan"), ("reading notes", "body_md"), ("check-your-understanding", "quiz"),
            ("hands-on lab author", "lab_md"), ("reviewing a hands-on lab", "lab_review"),
        ):
            if key in system:
                return step
        raise AssertionError("unknown step prompt")

    async def __call__(self, cfg, system, user, *, max_tokens=4096, model=None, timeout=None, reasoning_effort=None, json_mode=False, max_retries=None):
        from app.services.ai_providers import AIProviderError, Completion

        assert max_retries == 0  # studio calls never retry inside the SDK
        step = self._step(system)
        if self.timeouts:
            self.timeouts -= 1
            raise AIProviderError("Couldn't reach the provider.", maybe_billed=True)
        title = next((ln.split(": ", 1)[1] for ln in user.splitlines() if ln.startswith("This item: ")), "")
        self.calls.append({"step": step, "model": model, "effort": reasoning_effort, "json": json_mode, "user": user, "title": title})
        left = self.fail.get(step, 0)
        if left or any(step == st and needle in user for st, needle in self.always_bad):
            self.fail[step] = max(0, left - 1)
            return Completion("this is not json", "end", 900, 100, 0)
        text = {
            "outline": lambda: json.dumps(self.outline),
            "script": lambda: json.dumps(_script(title or "Lesson")),
            "review_fix": lambda: json.dumps({"script": json.loads(user.split("Script:\n", 1)[1]), "notes": ["Checked the facts."]}),
            "scene_plan": lambda: json.dumps({"scenes": [
                {"id": "s1", "template": "title", "title": "DNS", "cues": [{"line": "l1", "keyword": "resolver", "action": "show"}]},
                {"id": "s2", "template": "bullets", "items": ["Ask", "Cache"], "cues": [{"line": "l5", "keyword": "cache"}]},
            ]}),
            "body_md": lambda: BODY_MD,
            "quiz": lambda: json.dumps(QUIZ),
            "lab_md": lambda: LAB_MD,
            "lab_review": lambda: json.dumps({"lab_md": LAB_MD + "\n\n## Clean up\nNothing to remove.", "notes": "Commands checked."}),
        }[step]()
        return Completion(text, "end", 2000, 1000, 500)


@pytest.fixture
def env(monkeypatch):
    from app.config import get_settings
    from app.services import ai_providers, error_log
    from app.services.ai_providers import ProviderConfig
    from app.services.course_studio import engine, render, worker

    fake = FakeAI()
    monkeypatch.setattr(ai_providers, "complete_with", fake)

    async def fake_provider(db, s):
        return ProviderConfig("Azure test", "azure_openai", "https://example.invalid", "gpt-4.1-mini", "k")

    monkeypatch.setattr(engine, "studio_provider", fake_provider)
    errors: list[str] = []

    async def fake_record_error(exc, *, source, method="", path="", route=None):
        errors.append(f"{source} {path}: {exc!r}")

    monkeypatch.setattr(error_log, "record_error", fake_record_error)
    monkeypatch.setattr(worker, "record_error", fake_record_error)
    dispatched: list[str] = []

    async def fake_dispatch(s, render_id):
        if getattr(fake, "dispatch_fails", False):
            raise render.DispatchError("GitHub refused the token (test).")
        dispatched.append(render_id)

    monkeypatch.setattr(render, "dispatch_workflow", fake_dispatch)
    monkeypatch.setattr(get_settings(), "azure_storage_connection_string", FAKE_CONN)
    fake.errors, fake.dispatched = errors, dispatched
    return fake


async def _clear_studio(db):
    from sqlalchemy import delete

    from app.models.course_studio import AIUsageLog, CourseGenItem, CourseGenJob, CourseStudioSettings

    await db.rollback()
    for model in (AIUsageLog, CourseGenItem, CourseGenJob, CourseStudioSettings):
        await db.execute(delete(model))
    await db.commit()


async def _setup(db):
    from app.core.security import create_token
    from app.models.user import Role, User
    from app.services.course_studio.settings import get_studio_settings

    await _clear_studio(db)
    admin = User(name="Studio Admin", email=f"cs-admin-{uuid.uuid4().hex[:8]}@example.com", role=Role.ADMIN, phone_number="+910000000000")
    db.add(admin)
    await db.commit()
    s = await get_studio_settings(db)
    s.enabled = True
    await db.commit()
    token = create_token(admin.id, admin.role.value, "access", has_phone=True)
    return admin, {"Authorization": f"Bearer {token}"}


async def _cleanup(db, admin):
    from sqlalchemy import delete, select

    from app.models.course import Course, Lesson, Quiz, QuizQuestion, Section, SectionLesson, SectionQuiz
    from app.models.lab import CourseLabAttachment, Lab
    from app.models.user import User

    admin_id = admin.__dict__.get("id") or admin.id
    await db.rollback()
    admin = type("A", (), {"id": admin_id})
    await _clear_studio(db)
    course_ids = list(await db.scalars(select(Course.id).where(Course.instructor_id == admin.id)))
    section_ids = list(await db.scalars(select(Section.id).where(Section.course_id.in_(course_ids))))
    quiz_ids = list(await db.scalars(select(Quiz.id).where(Quiz.instructor_id == admin.id)))
    await db.execute(delete(CourseLabAttachment).where(CourseLabAttachment.course_id.in_(course_ids)))
    await db.execute(delete(Lab).where(Lab.instructor_id == admin.id))
    await db.execute(delete(SectionQuiz).where(SectionQuiz.section_id.in_(section_ids)))
    await db.execute(delete(SectionLesson).where(SectionLesson.section_id.in_(section_ids)))
    await db.execute(delete(QuizQuestion).where(QuizQuestion.quiz_id.in_(quiz_ids)))
    await db.execute(delete(Quiz).where(Quiz.id.in_(quiz_ids)))
    await db.execute(delete(Section).where(Section.id.in_(section_ids)))
    await db.execute(delete(Lesson).where(Lesson.instructor_id == admin.id))
    await db.execute(delete(Course).where(Course.id.in_(course_ids)))
    await db.execute(delete(User).where(User.id == admin.id))
    await db.commit()


def run(coro_fn):
    async def wrapper():
        from app.database import engine

        try:
            await coro_fn()
        finally:
            await engine.dispose()

    asyncio.run(wrapper())


async def _drain(limit=80):
    from app.services.course_studio.worker import run_once

    for _ in range(limit):
        if not await run_once():
            return
    raise AssertionError("worker never ran out of work")


def test_outline_approve_build_retry_and_usage(env):
    fake = env

    async def scenario():
        import httpx2 as httpx
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.course import Course, CourseStatus, Lesson, LessonType, Quiz, Section, SectionLesson, SectionQuiz
        from app.models.course_studio import AIUsageLog
        from app.services.course_studio.html import markdown_to_html
        from app.services.course_studio.worker import reset_interrupted, run_once

        async with AsyncSessionLocal() as db:
            admin, auth = await _setup(db)
            try:
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    base = "/api/admin/course-studio"
                    assert (await client.get(f"{base}/jobs")).status_code == 401
                    r = await client.post(f"{base}/jobs", headers=auth, json={"topic": "x"})
                    assert r.status_code == 422
                    r = await client.post(f"{base}/jobs", headers=auth, json={"topic": "Computer networking", "level": "beginner", "target_lessons": 3, "target_minutes": 4})
                    assert r.status_code == 201, r.text
                    job = r.json()
                    assert job["status"] == "outlining" and job["items"] == []

                    # Outline: one bad reply, then a good one.
                    fake.fail["outline"] = 1
                    assert await run_once()
                    job = (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "outlining" and "JSON" in job["error"]
                    assert await run_once()
                    job = (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "outline_ready" and job["error"] is None, job
                    assert job["outline"]["sections"][0]["items"][0]["title"] == "How DNS works"
                    assert fake.calls[-1]["model"] == "gpt-5-5" and fake.calls[-1]["effort"] == "medium"
                    assert job["cost_inr"] > 0

                    # Outline edits are validated.
                    bad = {**job["outline"], "sections": []}
                    r = await client.put(f"{base}/jobs/{job['id']}/outline", headers=auth, json={"outline": bad})
                    assert r.status_code == 422
                    edited = job["outline"]
                    edited["sections"][0]["title"] = "Names, numbers and caches"
                    r = await client.put(f"{base}/jobs/{job['id']}/outline", headers=auth, json={"outline": edited})
                    assert r.status_code == 200 and r.json()["outline"]["sections"][0]["title"] == "Names, numbers and caches"

                    # Approve: draft course, sections and placeholder lessons.
                    r = await client.post(f"{base}/jobs/{job['id']}/approve", headers=auth)
                    assert r.status_code == 200, r.text
                    job = r.json()
                    assert job["status"] == "building" and job["items_total"] == 3
                    assert (await client.post(f"{base}/jobs/{job['id']}/approve", headers=auth)).status_code == 409
                    course = await db.get(Course, uuid.UUID(job["course_id"]))
                    assert course.status == CourseStatus.DRAFT and course.instructor_id == admin.id
                    assert course.who_this_is_for == ["New engineers"] and job["course_title"] == course.title
                    sections = list(await db.scalars(select(Section).where(Section.course_id == course.id).order_by(Section.order)))
                    assert [s.title for s in sections] == ["Names, numbers and caches", "Hands on"]
                    # Lessons are only ever added to a draft course (they start empty).
                    course.status = CourseStatus.PUBLISHED
                    await db.commit()
                    r = await client.post(f"{base}/jobs", headers=auth, json={"topic": "More DNS", "course_id": str(course.id)})
                    assert r.status_code == 409 and "draft course" in r.json()["detail"]
                    course.status = CourseStatus.DRAFT
                    await db.commit()
                    items = job["items"]
                    assert [i["kind"] for i in items] == ["lesson", "lesson", "lab"]
                    assert all(i["lesson_id"] and i["status"] == "queued" for i in items)
                    assert items[0]["step"] == "script" and items[2]["step"] == "lab_md"

                    # Build: quiz fails once (retried), the second lesson's review always fails.
                    fake.fail["quiz"] = 1
                    fake.always_bad.add(("review_fix", '"title": "IP addresses"'))
                    await _drain()
                    job = (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "done", job
                    assert (job["items_done"], job["items_failed"]) == (2, 1)
                    a, b, lab = job["items"]
                    assert a["status"] == "done" and a["step"] == "done" and a["quiz_id"] and a["has_script"]
                    assert b["status"] == "failed" and b["step"] == "review_fix" and b["attempts"] == 3 and "JSON" in b["error"]
                    assert sum(1 for c in fake.calls if c["step"] == "review_fix" and '"title": "IP addresses"' in c["user"]) == 3
                    assert lab["status"] == "done" and lab["has_lab"] and not lab["has_script"]
                    assert not fake.errors, fake.errors

                    # Lesson written: reading notes, spoken length, quiz right after it.
                    lesson = await db.get(Lesson, uuid.UUID(a["lesson_id"]))
                    await db.refresh(lesson)
                    assert lesson.type == LessonType.TEXT and lesson.body_content == markdown_to_html(BODY_MD.strip())
                    words = 8 * len(_script("x")["lines"][0]["text"].split())
                    assert lesson.duration_seconds == max(60, round(words / 145 * 60))
                    link = await db.scalar(select(SectionLesson).where(SectionLesson.lesson_id == lesson.id))
                    qlink = await db.scalar(select(SectionQuiz).where(SectionQuiz.quiz_id == uuid.UUID(a["quiz_id"])))
                    assert qlink.section_id == link.section_id and qlink.order == link.order + 1
                    quiz = await db.get(Quiz, uuid.UUID(a["quiz_id"]))
                    await db.refresh(quiz, ["questions"])
                    assert len(quiz.questions) == 4 and quiz.questions[1].data == {"options": ["A", "B", "C", "D"], "correct_index": 1}
                    lab_lesson = await db.get(Lesson, uuid.UUID(lab["lesson_id"]))
                    await db.refresh(lab_lesson)
                    assert "<h2>Clean up</h2>" in lab_lesson.body_content

                    detail = (await client.get(f"{base}/jobs/{job['id']}/items/{a['id']}", headers=auth)).json()
                    assert detail["scene_plan"]["scenes"][0]["cues"][0]["keyword"] == "resolver"
                    assert detail["review_notes"] == "- Checked the facts." and detail["quiz"]["questions"][0]["type"] == "MCQ"
                    light = [c for c in fake.calls if c["step"] in ("body_md", "quiz")]
                    assert light and all(c["model"] == "gpt-4.1-mini" and c["effort"] is None for c in light)

                    # Retry the failed item from its failed step; the job builds again.
                    fake.always_bad.clear()
                    r = await client.post(f"{base}/jobs/{job['id']}/items/{b['id']}/retry", headers=auth)
                    assert r.status_code == 200 and r.json()["status"] == "queued" and r.json()["step"] == "review_fix"
                    assert (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()["status"] == "building"
                    await _drain()
                    job = (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "done" and (job["items_done"], job["items_failed"]) == (3, 0)

                    # Regenerate with feedback restarts from the first step; feedback reaches the prompt.
                    r = await client.post(f"{base}/jobs/{job['id']}/items/{a['id']}/regenerate", headers=auth, json={"feedback": "Use a train station analogy"})
                    assert r.status_code == 200 and r.json()["step"] == "script"
                    await _drain()
                    assert any("train station analogy" in c["user"] for c in fake.calls if c["step"] == "script")
                    quizzes = list(await db.scalars(select(SectionQuiz).where(SectionQuiz.quiz_id == uuid.UUID(a["quiz_id"]))))
                    assert len(quizzes) == 1  # same quiz reused, not duplicated

                    # Usage: every call logged against the job.
                    usage = (await client.get(f"{base}/usage", headers=auth)).json()
                    logged = list(await db.scalars(select(AIUsageLog)))
                    assert len(logged) == len(fake.calls)
                    assert {m["model"] for m in usage["by_model"]} == {"gpt-5-5", "gpt-4.1-mini"}
                    assert abs(usage["period_spent_inr"] - sum(float(x.cost_inr) for x in logged)) < 0.01
                    assert len(usage["recent"]) == 20 and usage["recent"][0]["job_id"] == job["id"]

                    # Interrupted items go back to the queue on startup.
                    from app.models.course_studio import CourseGenItem

                    item = await db.get(CourseGenItem, uuid.UUID(a["id"]))
                    item.status = "running"
                    await db.commit()
                    assert await reset_interrupted() == 1

                    # Delete: refused while approved (not cancelled); the course survives a delete.
                    assert (await client.delete(f"{base}/jobs/{job['id']}", headers=auth)).status_code == 409
                    assert (await client.post(f"{base}/jobs/{job['id']}/cancel", headers=auth)).json()["status"] == "cancelled"
                    assert (await client.delete(f"{base}/jobs/{job['id']}", headers=auth)).status_code == 204
                    assert await db.scalar(select(Course.id).where(Course.id == course.id)) is not None
            finally:
                await _cleanup(db, admin)

    run(scenario)


def test_spend_stop_pauses_and_resumes(env):
    fake = env

    async def scenario():
        import httpx2 as httpx
        from decimal import Decimal

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.services.course_studio.settings import get_studio_settings
        from sqlalchemy import select

        from app.models.course_studio import AIUsageLog
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, auth = await _setup(db)
            try:
                s = await get_studio_settings(db)
                s.daily_cap_inr = Decimal("1")  # less than one main-model call could cost
                await db.commit()
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    base = "/api/admin/course-studio"
                    job = (await client.post(f"{base}/jobs", headers=auth, json={"topic": "Linux basics"})).json()
                    assert await run_once()
                    job = (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "paused" and fake.calls == []
                    assert job["pause_reason"] == "Paused: daily AI limit reached (₹0 of ₹1)"

                    # Still over: the worker leaves it paused (no call, no failure).
                    assert not await run_once()
                    assert (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()["status"] == "paused"

                    # Room again (as on a new day): it resumes by itself and runs,
                    # once the job has been paused for a minute (no flip-flopping).
                    s.daily_cap_inr = Decimal("1500")
                    await db.commit()
                    assert not await run_once()
                    from app.services.course_studio import worker as worker_mod

                    worker_mod.RESUME_AFTER_SECONDS = -5
                    try:
                        assert await run_once()
                    finally:
                        worker_mod.RESUME_AFTER_SECONDS = 60
                    job = (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()
                    assert job["status"] == "outline_ready" and len(fake.calls) == 1

                    # An admin pause is not lifted by the worker; Resume is.
                    r = await client.post(f"{base}/jobs/{job['id']}/regenerate-outline", headers=auth, json={"feedback": "Fewer labs"})
                    assert r.json()["status"] == "outlining"
                    r = await client.post(f"{base}/jobs/{job['id']}/pause", headers=auth)
                    assert r.json()["status"] == "paused" and r.json()["pause_reason"] == "Paused by an admin"
                    assert not await run_once()
                    r = await client.post(f"{base}/jobs/{job['id']}/resume", headers=auth)
                    assert r.json()["status"] == "outlining"
                    assert await run_once()
                    assert "Fewer labs" in fake.calls[-1]["user"] and "previous outline" in fake.calls[-1]["user"]

                    # A call that times out may still be billed: its worst case is counted.
                    await client.post(f"{base}/jobs/{job['id']}/regenerate-outline", headers=auth)
                    fake.timeouts = 1
                    assert await run_once()
                    row = await db.scalar(
                        select(AIUsageLog).where(AIUsageLog.job_id == uuid.UUID(job["id"]), AIUsageLog.purpose.like("%(no reply)"))
                    )
                    assert row is not None and row.output_tokens > 0 and row.cost_inr > 0

                    # Switched off: nothing runs.
                    s.enabled = False
                    await db.commit()
                    await client.post(f"{base}/jobs/{job['id']}/regenerate-outline", headers=auth)
                    n = len(fake.calls)
                    assert not await run_once() and len(fake.calls) == n
            finally:
                await _cleanup(db, admin)

    run(scenario)


def test_settings_render_dispatch_hmac_and_callback(env):
    fake = env

    async def scenario():
        import httpx2 as httpx
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.main import app
        from app.models.course import Lesson, LessonType, VideoProvider
        from app.models.course_studio import CourseGenItem, CourseStudioSettings
        from app.schemas.course import LessonPublicRead
        from app.services.course_studio import render
        from app.services.course_studio.html import markdown_to_html

        async with AsyncSessionLocal() as db:
            admin, auth = await _setup(db)
            try:
                transport = httpx.ASGITransport(app=app)
                async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                    base = "/api/admin/course-studio"
                    settings = (await client.get(f"{base}/settings", headers=auth)).json()
                    assert settings["main_model"] == "gpt-5-5" and settings["billing_day"] == 10
                    assert settings["prices"]["gpt-5-5"] == {"in": 5.0, "cached_in": 0.5, "out": 30.0}
                    assert settings["has_github_token"] is False and settings["render_repo"] == "webmagicinformatica/wm-course-renderer"

                    # A built lesson to render.
                    job = (await client.post(f"{base}/jobs", headers=auth, json={"topic": "DNS in depth", "target_lessons": 3})).json()
                    await _drain()
                    job = (await client.post(f"{base}/jobs/{job['id']}/approve", headers=auth)).json()
                    await _drain()
                    job = (await client.get(f"{base}/jobs/{job['id']}", headers=auth)).json()
                    lesson_item = job["items"][0]
                    assert lesson_item["status"] == "done"

                    # Not set up yet: 409 with a readable reason.
                    r = await client.post(f"{base}/jobs/{job['id']}/render", headers=auth)
                    assert r.status_code == 409 and "switched off" in r.json()["detail"]

                    put = {**settings, "render_enabled": True, "github_token": "github_pat_test"}
                    put.pop("provider_name")
                    r = await client.put(f"{base}/settings", headers=auth, json=put)
                    assert r.status_code == 200 and r.json()["has_github_token"] is True
                    r = await client.post(f"{base}/jobs/{job['id']}/render", headers=auth)
                    assert r.status_code == 409 and "render secret" in r.json()["detail"]
                    secret = (await client.post(f"{base}/settings/render-secret", headers=auth)).json()["secret"]
                    assert len(secret) == 64
                    row = await db.get(CourseStudioSettings, 1)
                    await db.refresh(row)
                    assert secret not in (row.encrypted_render_secret or "")
                    # Omitted token keeps it; "" clears it.
                    put.pop("github_token")
                    assert (await client.put(f"{base}/settings", headers=auth, json=put)).json()["has_github_token"] is True

                    # Dispatch: only lessons with script + scene plan (not the lab).
                    r = await client.post(f"{base}/jobs/{job['id']}/render", headers=auth)
                    assert r.status_code == 200, r.text
                    rendered = [i for i in r.json()["items"] if i["render_status"] == "queued"]
                    assert len(rendered) == 2 and len(fake.dispatched) == 2
                    item = await db.get(CourseGenItem, uuid.UUID(lesson_item["id"]))
                    await db.refresh(item)
                    rid = str(item.render_id)
                    assert rid in fake.dispatched

                    # A lesson already rendering can't be sent twice...
                    one = f"{base}/jobs/{job['id']}/items/{job['items'][1]['id']}/render"
                    assert (await client.post(one, headers=auth)).status_code == 409
                    # ...until the run is lost: the worker's sweep marks it failed.
                    other_item = await db.get(CourseGenItem, uuid.UUID(job["items"][1]["id"]))
                    other_item.render_started_at = datetime.now(UTC) - timedelta(hours=3)
                    await db.commit()
                    from app.services.course_studio.worker import sweep

                    await sweep(db)
                    await db.refresh(other_item)
                    assert other_item.render_status == "failed" and "never reported back" in other_item.render_error

                    # A failing dispatch marks just that item failed.
                    fake.dispatch_fails = True
                    r = await client.post(f"{base}/jobs/{job['id']}/items/{job['items'][1]['id']}/render", headers=auth)
                    assert r.status_code == 200 and r.json()["render_status"] == "failed" and "GitHub" in r.json()["render_error"]
                    fake.dispatch_fails = False
                    r = await client.post(f"{base}/jobs/{job['id']}/items/{job['items'][2]['id']}/render", headers=auth)
                    assert r.status_code == 409  # a lab has no video

                    # Runner API: HMAC accept / reject / expired.
                    url = f"/api/course-studio/render/{rid}"
                    now = int(time.time())

                    def h(ts, sig=None):
                        return {"X-Render-Timestamp": str(ts), "X-Render-Signature": sig or render.sign(secret, rid, ts, method="GET", action="job")}

                    async def cb(data, ts=None, sig=None):
                        raw = json.dumps(data).encode()
                        ts = now if ts is None else ts
                        sig = sig or render.sign(secret, rid, ts, method="POST", action="callback", body=raw)
                        headers = {"X-Render-Timestamp": str(ts), "X-Render-Signature": sig, "Content-Type": "application/json"}
                        return await client.post(f"{url}/callback", headers=headers, content=raw)

                    assert (await client.get(f"{url}/job")).status_code == 401
                    assert (await client.get(f"{url}/job", headers=h(now, "0" * 64))).status_code == 401
                    assert (await client.get(f"{url}/job", headers=h(now - 700))).status_code == 401
                    other = str(uuid.uuid4())
                    r = await client.get(f"/api/course-studio/render/{other}/job", headers={"X-Render-Timestamp": str(now), "X-Render-Signature": render.sign(secret, other, now, method="GET", action="job")})
                    assert r.status_code == 404
                    r = await client.get(f"{url}/job", headers=h(now))
                    assert r.status_code == 200, r.text
                    body = r.json()
                    assert body["voice"] == "kokoro:am_fenrir" and body["brand"] == "WebMagic Informatica"
                    assert body["script"]["lines"] and body["scene_plan"]["scenes"]
                    blob = f"course-studio/{job['id']}/{item.id}/{rid}"
                    assert body["upload"]["video_put_url"].startswith(f"https://studiotest.blob.core.windows.net/lms-files/{blob}.mp4?")
                    assert "sp=cw" in body["upload"]["video_put_url"] and f"{blob}.vtt?" in body["upload"]["captions_put_url"]

                    # Callbacks: rendering → done converts the lesson to a VIDEO lesson.
                    r = await cb({"status": "rendering", "run_url": "https://github.com/x/y/actions/runs/1"})
                    assert r.json()["render_status"] == "rendering"
                    r = await cb({"status": "done", "seconds": 300}, sig="f" * 64)
                    assert r.status_code == 401
                    # A job signature doesn't work on the callback, and a signed body can't be swapped.
                    r = await client.post(f"{url}/callback", headers=h(now), json={"status": "done", "seconds": 300})
                    assert r.status_code == 401
                    signed = render.sign(secret, rid, now, method="POST", action="callback", body=b'{"status": "failed"}')
                    r = await cb({"status": "done", "seconds": 300}, sig=signed)
                    assert r.status_code == 401
                    r = await client.get(f"{url}/job", headers={"X-Render-Timestamp": str(now), "X-Render-Signature": ("\u00e9" * 32).encode()})
                    assert r.status_code == 401
                    r = await cb({"status": "done", "seconds": 312.4})
                    assert r.status_code == 200 and r.json()["render_status"] == "done"
                    lesson = await db.get(Lesson, item.lesson_id)
                    await db.refresh(lesson)
                    assert lesson.type == LessonType.VIDEO and lesson.video_provider == VideoProvider.S3
                    assert lesson.video_url == f"https://studiotest.blob.core.windows.net/lms-files/{blob}.mp4"
                    assert lesson.duration_seconds == 312 and lesson.body_content == markdown_to_html(BODY_MD.strip())
                    await db.refresh(item)
                    assert (item.video_blob, item.captions_blob, item.video_seconds) == (f"{blob}.mp4", f"{blob}.vtt", 312)

                    # Learners get a short-lived read link; YouTube lessons are untouched.
                    await db.refresh(lesson, ["resources"])
                    played = LessonPublicRead.from_lesson(lesson).video_url
                    assert played.startswith(lesson.video_url + "?") and "sp=r" in played
                    chapters = LessonPublicRead.from_lesson(lesson).chapters_url
                    assert chapters and f"/{blob}.chapters.vtt?" in chapters and "sp=r" in chapters
                    yt = Lesson(id=uuid.uuid4(), is_preview=False, title="t", type=LessonType.VIDEO, video_provider=VideoProvider.YOUTUBE,
                                video_url="https://www.youtube.com/watch?v=abc", instructor_id=admin.id, resources=[])
                    assert LessonPublicRead.from_lesson(yt).video_url == "https://www.youtube.com/watch?v=abc"
                    assert LessonPublicRead.from_lesson(yt).chapters_url is None
                    # Other blobs in the container (backups, certificates) are never signed.
                    from app.services import storage

                    for other_blob in ("db-backups/x.dump", f"course-studio/{job['id']}/../../db-backups/x.mp4"):
                        u = f"https://studiotest.blob.core.windows.net/lms-files/{other_blob}"
                        assert storage.playable_video_url(u) == u and storage.playable_captions_url(u) is None
                        assert storage.playable_chapters_url(u) is None

                    # Regenerating a rendered lesson flags its video as outdated (the old one keeps playing).
                    r = await client.post(f"{base}/jobs/{job['id']}/items/{item.id}/regenerate", headers=auth, json={"feedback": "shorter"})
                    assert r.status_code == 200 and r.json()["render_status"] == "outdated"

                    # A failed render keeps its reason.
                    item2 = await db.scalar(select(CourseGenItem).where(CourseGenItem.id == uuid.UUID(job["items"][0]["id"])))
                    r = await cb({"status": "failed", "error": "ffmpeg crashed"})
                    await db.refresh(item2)
                    assert item2.render_status == "failed" and item2.render_error == "ffmpeg crashed"

                    # Clearing the token blocks renders again.
                    put["github_token"] = ""
                    assert (await client.put(f"{base}/settings", headers=auth, json=put)).json()["has_github_token"] is False
            finally:
                await _cleanup(db, admin)

    run(scenario)
