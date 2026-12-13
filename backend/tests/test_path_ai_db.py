"""Tests for AI on learning paths and certification tracks (Phase 8c)
against Postgres: build / improve / domains proposals through the studio
worker, course matching (unknown ids dropped), apply and discard, "Create
missing course" → course job → approve → the course joins the path, the
spend stop leaving a proposal queued, and admin-only access. The AI provider
is faked; nothing leaves the machine.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5439/lms_test \\
        .venv/bin/python -m pytest tests/test_path_ai_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import asyncio
import json
import os
import uuid

import pytest

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

BASE = "/api/admin/course-studio/paths"
BOGUS = str(uuid.uuid4())


class FakeAI:
    """Stands in for ai_providers.complete_with; replies by prompt. Each
    reply is a function of the user prompt, set by the test."""

    def __init__(self):
        self.calls: list[dict] = []
        self.replies: dict[str, object] = {}
        self.bad: dict[str, int] = {}  # step -> how many non-JSON replies to give next
        self.stop: dict[str, str] = {}  # step -> stop reason to reply with once ("max_tokens")

    @staticmethod
    def _step(system: str) -> str:
        for key, step in (
            ("learning path designer", "build_path"), ("certification prep designer", "build_cert"),
            ("editor improving", "improve"), ("exam domain mapper", "domains"),
            ("lead curriculum designer", "outline"),
        ):
            if key in system:
                return step
        raise AssertionError("unknown prompt")

    async def __call__(self, cfg, system, user, *, max_tokens=4096, model=None, timeout=None, reasoning_effort=None, json_mode=False, max_retries=None):
        from app.services.ai_providers import Completion

        step = self._step(system)
        self.calls.append({"step": step, "user": user, "model": model, "system": system})
        if self.bad.get(step):
            self.bad[step] -= 1
            return Completion("not json at all", "end", 900, 100, 0)
        reply = self.replies[step]
        data = reply(user) if callable(reply) else reply
        return Completion(json.dumps(data), self.stop.pop(step, "end"), 3000, 0, 1500)


@pytest.fixture
def env(monkeypatch):
    from app.services import ai_providers, error_log
    from app.services.ai_providers import ProviderConfig
    from app.services.course_studio import engine, worker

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
    fake.errors = errors
    return fake


def run(coro_fn):
    async def wrapper():
        from app.database import engine

        try:
            await coro_fn()
        finally:
            await engine.dispose()

    asyncio.run(wrapper())


async def _setup(db):
    """An admin, a student, the studio switched on, and four courses: two
    published, one coming soon, one draft (never offered to the model)."""
    from sqlalchemy import delete

    from app.core.security import create_token
    from app.models.course import (
        Course,
        CourseStatus,
        Lesson,
        LessonType,
        Section,
        SectionLesson,
    )
    from app.models.course_studio import (
        AIUsageLog,
        CourseGenItem,
        CourseGenJob,
        CourseStudioSettings,
    )
    from app.models.path_ai import AIPathProposal
    from app.models.user import Role, User
    from app.services.course_studio.settings import get_studio_settings

    await db.rollback()
    for model in (AIPathProposal, AIUsageLog, CourseGenItem, CourseGenJob, CourseStudioSettings):
        await db.execute(delete(model))
    await db.commit()
    tag = uuid.uuid4().hex[:8]
    admin = User(name="Path Admin", email=f"pa-admin-{tag}@example.com", role=Role.ADMIN, phone_number="+910000000000")
    student = User(name="Path Student", email=f"pa-student-{tag}@example.com", role=Role.STUDENT, phone_number="+910000000001")
    db.add_all([admin, student])
    await db.commit()
    s = await get_studio_settings(db)
    s.enabled = True
    await db.commit()
    courses = {}
    for key, title, st in (
        ("linux", "Linux Fundamentals", CourseStatus.PUBLISHED),
        ("docker", "Docker Zero to Pro", CourseStatus.PUBLISHED),
        ("k8s", "Kubernetes Basics", CourseStatus.COMING_SOON),
        ("draft", "Secret Draft Course", CourseStatus.DRAFT),
    ):
        c = Course(title=f"{title} {tag}", slug=f"pa-{key}-{tag}", status=st, instructor_id=admin.id, description=f"<p>About {title}.</p>")
        db.add(c)
        await db.flush()
        sec = Section(course_id=c.id, title=f"{title} essentials", order=0)
        db.add(sec)
        await db.flush()
        lessons = []
        for i in range(2):
            lesson = Lesson(instructor_id=admin.id, title=f"{title} lesson {i + 1}", type=LessonType.TEXT)
            db.add(lesson)
            await db.flush()
            db.add(SectionLesson(section_id=sec.id, lesson_id=lesson.id, order=i))
            lessons.append(str(lesson.id))
        courses[key] = {"id": str(c.id), "title": c.title, "lessons": lessons}
    await db.commit()
    auth = {"Authorization": f"Bearer {create_token(admin.id, admin.role.value, 'access', has_phone=True)}"}
    student_auth = {"Authorization": f"Bearer {create_token(student.id, student.role.value, 'access', has_phone=True)}"}
    return admin, student, auth, student_auth, courses


async def _cleanup(db, admin_id, student_id):
    from sqlalchemy import delete, select

    from app.models.certification import Certification, CertificationCourse
    from app.models.course import (
        Course,
        Lesson,
        Quiz,
        QuizQuestion,
        Section,
        SectionLesson,
        SectionQuiz,
    )
    from app.models.course_studio import AIUsageLog, CourseGenItem, CourseGenJob
    from app.models.learning_path import LearningPath, LearningPathCourse
    from app.models.path_ai import AIPathProposal
    from app.models.user import User

    await db.rollback()
    course_ids = list(await db.scalars(select(Course.id).where(Course.instructor_id == admin_id)))
    path_ids = list(await db.scalars(select(LearningPathCourse.learning_path_id).where(LearningPathCourse.course_id.in_(course_ids))))
    cert_ids = list(await db.scalars(select(CertificationCourse.certification_id).where(CertificationCourse.course_id.in_(course_ids))))
    made = list(await db.scalars(select(AIPathProposal.target_id).where(AIPathProposal.target_id.is_not(None))))
    for model in (AIPathProposal, AIUsageLog, CourseGenItem, CourseGenJob):
        await db.execute(delete(model))
    await db.execute(delete(LearningPathCourse).where(LearningPathCourse.learning_path_id.in_(path_ids + made)))
    await db.execute(delete(LearningPath).where(LearningPath.id.in_(path_ids + made)))
    await db.execute(delete(CertificationCourse).where(CertificationCourse.certification_id.in_(cert_ids + made)))
    await db.execute(delete(Certification).where(Certification.id.in_(cert_ids + made)))
    section_ids = list(await db.scalars(select(Section.id).where(Section.course_id.in_(course_ids))))
    quiz_ids = list(await db.scalars(select(Quiz.id).where(Quiz.instructor_id == admin_id)))
    await db.execute(delete(SectionQuiz).where(SectionQuiz.section_id.in_(section_ids)))
    await db.execute(delete(SectionLesson).where(SectionLesson.section_id.in_(section_ids)))
    await db.execute(delete(QuizQuestion).where(QuizQuestion.quiz_id.in_(quiz_ids)))
    await db.execute(delete(Quiz).where(Quiz.id.in_(quiz_ids)))
    await db.execute(delete(Section).where(Section.id.in_(section_ids)))
    await db.execute(delete(Lesson).where(Lesson.instructor_id == admin_id))
    await db.execute(delete(Course).where(Course.id.in_(course_ids)))
    await db.execute(delete(User).where(User.id.in_([admin_id, student_id])))
    await db.commit()


def _client():
    import httpx2 as httpx

    from app.main import app

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")


async def _make_path(db, title, course_stages, kind="path"):
    from app.models.certification import Certification, CertificationCourse
    from app.models.learning_path import LearningPath, LearningPathCourse

    tag = uuid.uuid4().hex[:6]
    if kind == "path":
        t = LearningPath(title=title, slug=f"pa-path-{tag}", description="<p>Old <strong>description</strong>.</p>", audience="Old audience.", outcomes=["Old outcome"], faqs=[])
    else:
        t = Certification(title=title, slug=f"pa-cert-{tag}", description="Old cert description.", exam_domains=[])
    db.add(t)
    await db.flush()
    for n, (cid, stage) in enumerate(course_stages):
        if kind == "path":
            db.add(LearningPathCourse(learning_path_id=t.id, course_id=uuid.UUID(cid), order=n, stage=stage))
        else:
            db.add(CertificationCourse(certification_id=t.id, course_id=uuid.UUID(cid), order=n, stage=stage))
    await db.commit()
    return str(t.id)


async def _items(db, kind, target_id):
    from sqlalchemy import select

    from app.models.certification import CertificationCourse
    from app.models.learning_path import LearningPathCourse

    if kind == "path":
        q = select(LearningPathCourse).where(LearningPathCourse.learning_path_id == uuid.UUID(target_id)).order_by(LearningPathCourse.order)
    else:
        q = select(CertificationCourse).where(CertificationCourse.certification_id == uuid.UUID(target_id)).order_by(CertificationCourse.order)
    rows = list(await db.scalars(q.execution_options(populate_existing=True)))
    return [(str(r.course_id), r.stage) for r in rows]


def _build_reply(c, missing=None):
    return {
        "title": "DevOps Engineer Path", "description": "From **Linux** to containers.", "audience": "New engineers.",
        "prerequisites": "Basic computer use.", "outcomes": ["Ship a container", " ", "Run Linux servers"],
        "faqs": [{"question": "How long?", "answer": "About three months."}],
        "courses": [
            {"course_id": c["docker"]["id"], "title": "x", "stage": "Containers", "reason": "Core skill."},
            {"course_id": BOGUS, "title": "Invented", "stage": "Foundations", "reason": "Made up."},
            {"course_id": c["linux"]["id"], "title": "y", "stage": "Foundations", "reason": "Basics."},
            {"course_id": c["draft"]["id"], "title": "z", "stage": "Foundations", "reason": "Draft."},
        ],
        "missing": missing if missing is not None else [
            {"title": "CI/CD Pipelines", "reason": "Automate releases.", "stage": "Delivery", "level": "Intermediate",
             "after_course_id": c["linux"]["id"]},
            {"title": "Terraform", "reason": "Infra as code.", "stage": "Delivery", "level": "expert", "after_course_id": BOGUS},
        ],
    }


def test_build_path_and_certification(env):
    fake = env

    async def scenario():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.certification import Certification, CertificationStatus
        from app.models.course_studio import AIUsageLog
        from app.models.learning_path import LearningPath, LearningPathStatus
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, student, auth, student_auth, c = await _setup(db)
            ids = (admin.id, student.id)
            try:
                async with _client() as client:
                    # Admin only.
                    assert (await client.get(f"{BASE}/proposals")).status_code == 401
                    r = await client.post(f"{BASE}/proposals", headers=student_auth, json={"kind": "path", "action": "build", "goal": "DevOps"})
                    assert r.status_code == 403
                    assert (await client.get(f"{BASE}/proposals", headers=student_auth)).status_code == 403
                    # Validation.
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build"})
                    assert r.status_code == 422
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "domains", "target_id": BOGUS})
                    assert r.status_code == 422
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "improve", "target_id": BOGUS})
                    assert r.status_code == 404

                    # Build a path: unknown and draft course ids are dropped.
                    fake.replies["build_path"] = _build_reply(c)
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "DevOps engineer", "audience": "Freshers", "level": "beginner"})
                    assert r.status_code == 201, r.text
                    p = r.json()
                    assert p["status"] == "queued" and p["proposal"] is None and p["target_id"] is None
                    assert await run_once()
                    p = (await client.get(f"{BASE}/proposals/{p['id']}", headers=auth)).json()
                    assert p["status"] == "ready", p
                    prop = p["proposal"]
                    assert [x["course_id"] for x in prop["courses"]] == [c["docker"]["id"], c["linux"]["id"]]
                    assert prop["courses"][0]["title"] == c["docker"]["title"]  # real title, not the model's
                    assert prop["outcomes"] == ["Ship a container", "Run Linux servers"]
                    m0, m1 = prop["missing"]
                    assert m0["level"] == "intermediate" and m0["after_course_id"] == c["linux"]["id"] and m0["job_id"] is None
                    assert m1["level"] is None and m1["after_course_id"] is None
                    assert "certification" not in prop
                    assert p["cost_inr"] > 0
                    call = fake.calls[-1]
                    assert call["model"] == "gpt-5-5" and "DevOps engineer" in call["user"]
                    assert c["k8s"]["id"] in call["user"] and c["draft"]["id"] not in call["user"]
                    assert "Kubernetes Basics essentials" in call["user"]  # section titles
                    usage = await db.scalar(select(AIUsageLog).where(AIUsageLog.purpose == "path_build"))
                    assert usage is not None and usage.job_id is None

                    # Listing.
                    listed = (await client.get(f"{BASE}/proposals?kind=path", headers=auth)).json()
                    assert listed[0]["id"] == p["id"]
                    assert (await client.get(f"{BASE}/proposals?kind=certification", headers=auth)).json() == []

                    # Apply: a DRAFT with the kept copy and the chosen courses, in the chosen order.
                    r = await client.post(f"{BASE}/proposals/{p['id']}/apply", headers=auth, json={
                        "keep": ["description", "outcomes"], "course_ids": [c["linux"]["id"], c["docker"]["id"]],
                    })
                    assert r.status_code == 200, r.text
                    out = r.json()
                    assert out["kind"] == "path"
                    path = await db.get(LearningPath, uuid.UUID(out["target_id"]))
                    assert path.status == LearningPathStatus.DRAFT and path.title == "DevOps Engineer Path"
                    assert path.slug.startswith("devops-engineer-path")
                    assert path.description == "<p>From <strong>Linux</strong> to containers.</p>" and path.outcomes == ["Ship a container", "Run Linux servers"]
                    assert path.audience is None and path.faqs == []  # not kept
                    assert await _items(db, "path", out["target_id"]) == [(c["linux"]["id"], "Foundations"), (c["docker"]["id"], "Containers")]
                    p = (await client.get(f"{BASE}/proposals/{p['id']}", headers=auth)).json()
                    assert p["status"] == "applied" and p["target_id"] == out["target_id"]
                    assert (await client.post(f"{BASE}/proposals/{p['id']}/apply", headers=auth, json={})).status_code == 409
                    assert (await client.get(f"{BASE}/proposals?target_id={out['target_id']}", headers=auth)).json()[0]["id"] == p["id"]

                    # Build a certification: exam facts and domains too.
                    cert_reply = {
                        **_build_reply(c, missing=[]), "title": "AWS SAA-C03",
                        "certification": {
                            "exam_duration": "130 minutes", "exam_questions": "65", "exam_fee": "USD 150",
                            "exam_delivery": "Pearson VUE", "official_url": "https://aws.amazon.com/certification/",
                            "exam_domains": [{"name": "Design secure architectures", "weight": "30%"}, {"name": "Design resilient architectures", "weight": 26}],
                        },
                    }
                    fake.replies["build_cert"] = cert_reply
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "certification", "action": "build", "goal": "AWS SAA-C03"})
                    cp = r.json()
                    assert await run_once()
                    cp = (await client.get(f"{BASE}/proposals/{cp['id']}", headers=auth)).json()
                    assert cp["status"] == "ready", cp
                    cprop = cp["proposal"]
                    assert cprop["certification"]["exam_domains"][0] == {"name": "Design secure architectures", "weight": 30}
                    assert cprop["audience"] == "" and cprop["outcomes"] == []  # certifications don't have these
                    assert [x["course_id"] for x in cprop["courses"]] == [c["docker"]["id"], c["linux"]["id"]]
                    r = await client.post(f"{BASE}/proposals/{cp['id']}/apply", headers=auth)
                    assert r.status_code == 200, r.text
                    cert = await db.get(Certification, uuid.UUID(r.json()["target_id"]))
                    assert cert.status == CertificationStatus.DRAFT and cert.exam_duration == "130 minutes"
                    assert cert.official_url == "https://aws.amazon.com/certification/" and cert.facts_checked_on is None
                    assert cert.exam_domains == [
                        {"name": "Design secure architectures", "weight_percent": 30, "course_id": None},
                        {"name": "Design resilient architectures", "weight_percent": 26, "course_id": None},
                    ]
                    assert cert.faqs == [{"question": "How long?", "answer": "About three months."}]
                    assert [x[0] for x in await _items(db, "certification", str(cert.id))] == [c["docker"]["id"], c["linux"]["id"]]

                    # Discard.
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "Cloud admin"})
                    dp = r.json()
                    r = await client.post(f"{BASE}/proposals/{dp['id']}/discard", headers=auth)
                    assert r.status_code == 200 and r.json()["status"] == "discarded"
                    assert (await client.post(f"{BASE}/proposals/{dp['id']}/discard", headers=auth)).status_code == 409
                    n = len(fake.calls)
                    assert not await run_once() and len(fake.calls) == n  # discarded: never run
                    assert not fake.errors, fake.errors
            finally:
                await _cleanup(db, *ids)

    run(scenario)


def test_improve_and_domains(env):
    fake = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.certification import Certification
        from app.models.learning_path import LearningPath
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, student, auth, student_auth, c = await _setup(db)
            ids = (admin.id, student.id)
            try:
                async with _client() as client:
                    # Improve a path: only kept fields are written; order on request.
                    path_id = await _make_path(db, "Ops path", [(c["linux"]["id"], "A"), (c["draft"]["id"], None), (c["docker"]["id"], "B")])
                    fake.replies["improve"] = {
                        "fields": {"description": "New description.", "audience": "  Career switchers.  ", "outcomes": ["New outcome"]},
                        "order": [
                            {"course_id": c["docker"]["id"], "stage": "Containers"},
                            {"course_id": BOGUS, "stage": "Nope"},
                            {"course_id": c["k8s"]["id"], "stage": "Orchestration"},
                            {"course_id": c["linux"]["id"], "stage": "Foundations"},
                        ],
                        "gaps": [{"title": "Monitoring", "reason": "No course covers it."}],
                    }
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "improve", "target_id": path_id})
                    p = r.json()
                    assert await run_once()
                    p = (await client.get(f"{BASE}/proposals/{p['id']}", headers=auth)).json()
                    assert p["status"] == "ready", p
                    prop = p["proposal"]
                    assert prop["fields"]["audience"] == "Career switchers."
                    assert [o["course_id"] for o in prop["order"]] == [c["docker"]["id"], c["k8s"]["id"], c["linux"]["id"]]
                    assert prop["gaps"] == [{"title": "Monitoring", "reason": "No course covers it."}]
                    # The target's own draft course is offered (it's on the path) with the current copy.
                    assert c["draft"]["id"] in fake.calls[-1]["user"] and "Old description." in fake.calls[-1]["user"]
                    assert "<strong>" not in fake.calls[-1]["user"]  # current copy goes as plain text
                    r = await client.post(f"{BASE}/proposals/{p['id']}/apply", headers=auth, json={"keep": ["audience"], "order": True})
                    assert r.status_code == 200, r.text
                    path = await db.get(LearningPath, uuid.UUID(path_id), populate_existing=True)
                    assert path.audience == "Career switchers." and path.description == "<p>Old <strong>description</strong>.</p>" and path.outcomes == ["Old outcome"]
                    assert await _items(db, "path", path_id) == [
                        (c["docker"]["id"], "Containers"), (c["k8s"]["id"], "Orchestration"), (c["linux"]["id"], "Foundations"),
                        (c["draft"]["id"], None),  # left out by the suggestion: kept, at the end
                    ]

                    # Improve without order: items untouched.
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "improve", "target_id": path_id})
                    assert await run_once()
                    r = await client.post(f"{BASE}/proposals/{r.json()['id']}/apply", headers=auth, json={"keep": ["description"]})
                    assert r.status_code == 200
                    await db.refresh(path)
                    assert path.description == "<p>New description.</p>"
                    assert [x[0] for x in await _items(db, "path", path_id)][0] == c["docker"]["id"]

                    # Empty suggestions aren't suggestions: they never wipe a field.
                    fake.replies["improve"] = {"fields": {"description": "  ", "audience": "", "outcomes": [], "faqs": []}, "order": [], "gaps": []}
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "improve", "target_id": path_id})
                    assert await run_once()
                    ep = (await client.get(f"{BASE}/proposals/{r.json()['id']}", headers=auth)).json()
                    assert ep["proposal"]["fields"] == {}
                    assert (await client.post(f"{BASE}/proposals/{ep['id']}/apply", headers=auth, json={})).status_code == 200
                    await db.refresh(path)
                    assert path.audience == "Career switchers." and path.description == "<p>New description.</p>"

                    # Exam domains for a certification.
                    cert_id = await _make_path(db, "AWS SAA", [(c["linux"]["id"], None), (c["docker"]["id"], None)], kind="certification")
                    fake.replies["domains"] = {
                        "source_url": "https://aws.amazon.com/exam-guide",
                        "domains": [
                            {"name": "Secure design", "weight": 30, "covered_by": [
                                {"course_id": c["linux"]["id"], "course_title": "?", "lesson_id": c["linux"]["lessons"][1], "lesson_title": "?"},
                            ]},
                            {"name": "Resilient design", "weight": "26%", "covered_by": [{"course_id": BOGUS, "course_title": "Invented"}], "uncovered": False},
                            {"name": "Cost design", "weight": 20, "covered_by": [
                                {"course_id": c["docker"]["id"], "lesson_id": c["linux"]["lessons"][0]},  # lesson of another course
                            ]},
                        ],
                    }
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "certification", "action": "domains", "target_id": cert_id})
                    dp = r.json()
                    assert await run_once()
                    dp = (await client.get(f"{BASE}/proposals/{dp['id']}", headers=auth)).json()
                    assert dp["status"] == "ready", dp
                    d1, d2, d3 = dp["proposal"]["domains"]
                    assert dp["proposal"]["source_url"] == "https://aws.amazon.com/exam-guide"
                    assert d1["covered_by"] == [{
                        "course_id": c["linux"]["id"], "course_title": c["linux"]["title"],
                        "lesson_id": c["linux"]["lessons"][1], "lesson_title": "Linux Fundamentals lesson 2",
                    }] and d1["uncovered"] is False
                    assert d2["covered_by"] == [] and d2["uncovered"] is True and d2["weight"] == 26
                    assert d3["covered_by"][0]["lesson_id"] is None and d3["covered_by"][0]["course_id"] == c["docker"]["id"]
                    call = fake.calls[-1]
                    assert "Linux Fundamentals lesson 2" in call["user"]  # lesson titles go to the model
                    # ...but only for the track's courses and close title matches.
                    assert c["k8s"]["id"] in call["user"] and "Kubernetes Basics lesson 1" not in call["user"]
                    r = await client.post(f"{BASE}/proposals/{dp['id']}/apply", headers=auth)
                    assert r.status_code == 200, r.text
                    cert = await db.get(Certification, uuid.UUID(cert_id), populate_existing=True)
                    assert cert.exam_domains == [
                        {"name": "Secure design", "weight_percent": 30, "course_id": c["linux"]["id"]},
                        {"name": "Resilient design", "weight_percent": 26, "course_id": None},
                        {"name": "Cost design", "weight_percent": 20, "course_id": c["docker"]["id"]},
                    ]
                    assert cert.facts_checked_on is None and cert.official_url is None

                    # A map with no domains can't be applied (it would wipe them).
                    fake.replies["domains"] = {"source_url": None, "domains": []}
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "certification", "action": "domains", "target_id": cert_id})
                    assert await run_once()
                    r = await client.post(f"{BASE}/proposals/{r.json()['id']}/apply", headers=auth)
                    assert r.status_code == 409 and "no exam domains" in r.json()["detail"]
                    await db.refresh(cert)
                    assert len(cert.exam_domains) == 3

                    # A path can't have a domain map; a bad reply is retried, then fails.
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "domains", "target_id": path_id})
                    assert r.status_code == 422
                    fake.bad["domains"] = 3
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "certification", "action": "domains", "target_id": cert_id})
                    fp = r.json()
                    for _ in range(3):
                        assert await run_once()
                    fp = (await client.get(f"{BASE}/proposals/{fp['id']}", headers=auth)).json()
                    assert fp["status"] == "failed" and "JSON" in fp["error"] and fp["proposal"] is None
                    assert not fake.errors, fake.errors
            finally:
                await _cleanup(db, *ids)

    run(scenario)


def test_missing_course_job_joins_path_on_approve(env):
    fake = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus
        from app.models.course_studio import CourseGenJob
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, student, auth, student_auth, c = await _setup(db)
            ids = (admin.id, student.id)
            try:
                async with _client() as client:
                    studio = "/api/admin/course-studio"
                    fake.replies["build_path"] = _build_reply(c)
                    outline_n = 0

                    def outline(user):
                        nonlocal outline_n
                        outline_n += 1
                        return {
                            "title": f"CI/CD Pipelines {outline_n} {uuid.uuid4().hex[:4]}", "description": "Pipelines.",
                            "sections": [{"title": "Basics", "items": [{"kind": "lesson", "title": "What CI is", "goals": ["Explain CI"], "minutes": 5}]}],
                        }

                    fake.replies["outline"] = outline

                    # Proposal applied first, then the missing course is created.
                    p = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "DevOps engineer", "audience": "Freshers"})).json()
                    assert await run_once()
                    # Not ready yet / unknown index.
                    r = await client.post(f"{BASE}/proposals/{p['id']}/missing/0/course", headers=auth)
                    assert r.status_code == 200, r.text
                    job_id = r.json()["job_id"]
                    assert (await client.post(f"{BASE}/proposals/{p['id']}/missing/0/course", headers=auth)).json()["job_id"] == job_id
                    assert (await client.post(f"{BASE}/proposals/{p['id']}/missing/9/course", headers=auth)).status_code == 404
                    prop = (await client.get(f"{BASE}/proposals/{p['id']}", headers=auth)).json()["proposal"]
                    assert prop["missing"][0]["job_id"] == job_id
                    job = await db.get(CourseGenJob, uuid.UUID(job_id))
                    assert job.topic == "CI/CD Pipelines" and job.level == "intermediate" and job.audience == "New engineers."
                    assert job.status == "outlining" and job.link["kind"] == "path" and job.link["stage"] == "Delivery"
                    assert job.link["target_id"] is None and job.link["proposal_id"] == p["id"]

                    r = await client.post(f"{BASE}/proposals/{p['id']}/apply", headers=auth, json={})
                    path_id = r.json()["target_id"]
                    assert [x[0] for x in await _items(db, "path", path_id)] == [c["docker"]["id"], c["linux"]["id"]]

                    # The job's outline, then approve: the new draft course joins after Linux.
                    assert await run_once()
                    r = await client.post(f"{studio}/jobs/{job_id}/approve", headers=auth)
                    assert r.status_code == 200, r.text
                    new_course = uuid.UUID(r.json()["course_id"])
                    assert (await db.get(Course, new_course)).status == CourseStatus.DRAFT
                    assert await _items(db, "path", path_id) == [
                        (c["docker"]["id"], "Containers"), (c["linux"]["id"], "Foundations"), (str(new_course), "Delivery"),
                    ]

                    # Course approved before the proposal is applied: applying adds it.
                    p2 = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "Platform engineer"})).json()
                    assert await run_once()
                    job2 = (await client.post(f"{BASE}/proposals/{p2['id']}/missing/0/course", headers=auth)).json()["job_id"]
                    assert await run_once()  # outline
                    r = await client.post(f"{studio}/jobs/{job2}/approve", headers=auth)
                    assert r.status_code == 200, r.text
                    course2 = r.json()["course_id"]
                    prop2 = (await client.get(f"{BASE}/proposals/{p2['id']}", headers=auth)).json()["proposal"]
                    assert prop2["missing"][0]["course_id"] == course2
                    r = await client.post(f"{BASE}/proposals/{p2['id']}/apply", headers=auth, json={"course_ids": [c["linux"]["id"], c["docker"]["id"]]})
                    assert r.status_code == 200, r.text
                    assert await _items(db, "path", r.json()["target_id"]) == [
                        (c["linux"]["id"], "Foundations"), (course2, "Delivery"), (c["docker"]["id"], "Containers"),
                    ]

                    # Studio off: no new proposals or course jobs.
                    from app.services.course_studio.settings import get_studio_settings

                    s = await get_studio_settings(db)
                    s.enabled = False
                    await db.commit()
                    r = await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "Anything"})
                    assert r.status_code == 409
                    assert not fake.errors, fake.errors
            finally:
                await _cleanup(db, *ids)

    run(scenario)


def test_spend_stop_leaves_proposal_queued(env):
    fake = env

    async def scenario():
        from decimal import Decimal

        from app.database import AsyncSessionLocal
        from app.services.course_studio import paths
        from app.services.course_studio.settings import get_studio_settings
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, student, auth, student_auth, c = await _setup(db)
            ids = (admin.id, student.id)
            try:
                s = await get_studio_settings(db)
                s.daily_cap_inr = Decimal("1")  # less than one main-model call could cost
                await db.commit()
                async with _client() as client:
                    fake.replies["build_path"] = _build_reply(c)
                    p = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "DevOps"})).json()
                    assert not await run_once()  # held, nothing else to do
                    p = (await client.get(f"{BASE}/proposals/{p['id']}", headers=auth)).json()
                    assert p["status"] == "queued" and p["error"].startswith("Paused: daily AI limit") and fake.calls == []

                    # Room again: tried at most once a minute, then it runs.
                    s.daily_cap_inr = Decimal("1500")
                    await db.commit()
                    assert not await run_once()
                    paths.PAUSE_RETRY_SECONDS = -5
                    try:
                        assert await run_once()
                    finally:
                        paths.PAUSE_RETRY_SECONDS = 60
                    p = (await client.get(f"{BASE}/proposals/{p['id']}", headers=auth)).json()
                    assert p["status"] == "ready" and p["error"] is None and len(fake.calls) == 1
            finally:
                await _cleanup(db, *ids)

    run(scenario)


def test_apply_with_admin_copy_sanitising_and_costs(env):
    fake = env

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.certification import Certification
        from app.models.learning_path import LearningPath
        from app.services.course_studio import paths
        from app.services.course_studio.worker import run_once

        async with AsyncSessionLocal() as db:
            admin, student, auth, student_auth, c = await _setup(db)
            ids = (admin.id, student.id)
            try:
                async with _client() as client:
                    # Model HTML is never stored raw: descriptions are Markdown, rendered and cleaned.
                    fake.replies["build_path"] = {**_build_reply(c), "description": 'Hi <script>alert(1)</script> <img src=x onerror="y">'}
                    p = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "DevOps"})).json()
                    assert await run_once()
                    r = await client.post(f"{BASE}/proposals/{p['id']}/apply", headers=auth, json={})
                    path = await db.get(LearningPath, uuid.UUID(r.json()["target_id"]))
                    assert "<script" not in path.description and "<img" not in path.description

                    # The review screen's edits in one call: copy replaces the proposal's
                    # values (and counts as kept), stages override, course_ids order.
                    fake.replies["build_path"] = _build_reply(c)
                    p = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "DevOps"})).json()
                    assert await run_once()
                    r = await client.post(f"{BASE}/proposals/{p['id']}/apply", headers=auth, json={
                        "keep": ["faqs"], "course_ids": [c["linux"]["id"], c["docker"]["id"]],
                        "copy": {
                            "title": "My Own Path", "description": "Line one.\n\n- first\n- second", "audience": "Edited audience.",
                            "outcomes": ["Edited outcome", " "], "stages": {c["linux"]["id"]: "Base camp"},
                        },
                    })
                    assert r.status_code == 200, r.text
                    path = await db.get(LearningPath, uuid.UUID(r.json()["target_id"]))
                    assert path.title == "My Own Path" and path.slug.startswith("my-own-path")
                    assert path.description == "<p>Line one.</p>\n<ul>\n<li>first</li>\n<li>second</li>\n</ul>"
                    assert path.audience == "Edited audience." and path.outcomes == ["Edited outcome"]
                    assert path.faqs == [{"question": "How long?", "answer": "About three months."}] and path.prerequisites is None
                    assert await _items(db, "path", str(path.id)) == [(c["linux"]["id"], "Base camp"), (c["docker"]["id"], "Containers")]

                    # Certification copy: exam facts merged, domains replaced; a bad link is refused.
                    fake.replies["build_cert"] = {**_build_reply(c, missing=[]), "title": "AWS SAA-C03", "certification": {
                        "exam_duration": "130 minutes", "official_url": "https://aws.amazon.com/x",
                        "exam_domains": [{"name": "Old", "weight": 10}]}}
                    cp = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "certification", "action": "build", "goal": "SAA"})).json()
                    assert await run_once()
                    bad = {"copy": {"certification": {"official_url": "ftp://nope"}}}
                    assert (await client.post(f"{BASE}/proposals/{cp['id']}/apply", headers=auth, json=bad)).status_code == 422
                    r = await client.post(f"{BASE}/proposals/{cp['id']}/apply", headers=auth, json={"copy": {"certification": {
                        "exam_fee": "USD 150", "exam_domains": [{"name": "Secure design", "weight": 30}]}}})
                    assert r.status_code == 200, r.text
                    cert = await db.get(Certification, uuid.UUID(r.json()["target_id"]))
                    assert cert.exam_duration == "130 minutes" and cert.exam_fee == "USD 150"
                    assert cert.exam_domains == [{"name": "Secure design", "weight_percent": 30, "course_id": None}]

                    # Two applies picking the same free slug: the second retries with a new suffix.
                    p = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "DevOps"})).json()
                    assert await run_once()
                    real = paths._unique_slug

                    async def taken(db_, model, title, fallback):
                        return path.slug  # already used by "My Own Path"

                    paths._unique_slug = taken
                    try:
                        r = await client.post(f"{BASE}/proposals/{p['id']}/apply", headers=auth, json={"copy": {"title": "My Own Path"}})
                    finally:
                        paths._unique_slug = real
                    assert r.status_code == 200, r.text
                    other = await db.get(LearningPath, uuid.UUID(r.json()["target_id"]))
                    assert other.slug.startswith(path.slug + "-") and other.id != path.id

                    # A reply cut off (max tokens) still adds its cost to the proposal.
                    fake.stop["build_path"] = "max_tokens"
                    p = (await client.post(f"{BASE}/proposals", headers=auth, json={"kind": "path", "action": "build", "goal": "DevOps"})).json()
                    assert await run_once()
                    p = (await client.get(f"{BASE}/proposals/{p['id']}", headers=auth)).json()
                    assert p["status"] == "queued" and "cut off" in p["error"] and p["cost_inr"] > 0
                    assert not fake.errors, fake.errors
            finally:
                await _cleanup(db, *ids)

    run(scenario)


def test_admin_description_is_sanitised(env):
    async def scenario():
        from app.database import AsyncSessionLocal

        async with AsyncSessionLocal() as db:
            admin, student, auth, student_auth, c = await _setup(db)
            ids = (admin.id, student.id)
            try:
                dirty = (
                    '<h2>Plan</h2><p onclick="x">Hi <u>u</u> <s>s</s><script>alert(1)</script>'
                    '<span style="color: rgb(255, 0, 0); position: fixed">red</span> <a href="javascript:y">j</a></p><img src=x>'
                )
                async with _client() as client:
                    for route in ("learning-paths", "certifications"):
                        r = await client.post(f"/api/admin/{route}", headers=auth, json={"title": f"Safe {route} {uuid.uuid4().hex[:6]}", "description": dirty})
                        assert r.status_code == 201, r.text
                        created = r.json()
                        r = await client.patch(f"/api/admin/{route}/{created['id']}", headers=auth, json={"description": dirty})
                        assert r.status_code == 200, r.text
                        for desc in (created["description"], r.json()["description"]):
                            # The editor's formatting stays; anything that runs code goes.
                            assert "<h2>Plan</h2>" in desc and "<u>u</u>" in desc and "<s>s</s>" in desc
                            assert '<span style="color:rgb(255, 0, 0)">red</span>' in desc
                            assert "script" not in desc and "onclick" not in desc and "<img" not in desc and "javascript" not in desc
                        # Clean these up with the rest (made by the admin, no courses).
                        await db.execute(__import__("sqlalchemy").text(
                            f"delete from {'learning_paths' if route == 'learning-paths' else 'certifications'} where id = :i"
                        ), {"i": created["id"]})
                    await db.commit()
            finally:
                await _cleanup(db, *ids)

    run(scenario)
