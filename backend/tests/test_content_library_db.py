"""End-to-end tests for the content library API (P10-11, docs/HANDOFF.md "Content library import (P10-11)")
against Postgres: the "content" service token (admin only; made, replaced and revoked; only its sha256 kept;
last used), 401s for a missing, wrong, revoked or video-pipeline token, the import (dry run changes nothing, a
real import creates a coming-soon course, bundle problems are a 422, refusals a 409, --replace backs up to
Blob first), and the ids and course list for the renderer sync. Blob Storage is faked.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5439/lms_test \\
        .venv/bin/python -m pytest tests/test_content_library_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import hashlib
import os
import uuid

import pytest

from tests.test_course_studio_db import run
from tests.test_import_course_outline_db import (
    _OWNER,
    _bundle,
    _cleanup,
    _setup,
    _structure,
)

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

BASE = "/api/content-library"
ADMIN = "/api/admin/service-tokens"


@pytest.fixture
def env(monkeypatch):
    from app.core import rate_limit
    from app.scripts import import_course_outline as imp

    monkeypatch.setattr(rate_limit, "_buckets", {})
    uploads: dict[str, bytes] = {}

    async def owner(db, course):
        return course.instructor_id if course is not None else _OWNER["id"]

    monkeypatch.setattr(imp, "_owner_id", owner)
    monkeypatch.setattr(imp, "upload_bytes", lambda name, data, ctype: uploads.__setitem__(name, data) or f"https://x/{name}")
    return uploads


def _client():
    import httpx2 as httpx

    from app.main import app

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")


async def _start(db):
    """The test admin with a bearer token, and no service token left from an earlier run."""
    from sqlalchemy import delete

    from app.core.security import create_token
    from app.models.service_token import ServiceToken

    admin, _ = await _setup(db)
    await db.execute(delete(ServiceToken))
    await db.commit()
    token = create_token(admin.id, "ADMIN", "access", has_phone=True)
    return admin, {"Authorization": f"Bearer {token}"}


async def _finish(db, admin):
    from sqlalchemy import delete

    from app.models.service_token import ServiceToken

    await db.rollback()
    await db.execute(delete(ServiceToken))
    await db.commit()
    await _cleanup(db, admin)


async def _student(db):
    from app.core.security import create_token
    from app.models.user import Role, User

    u = User(name="Learner", email=f"cl-student-{uuid.uuid4().hex[:8]}@example.com", role=Role.STUDENT, phone_number="+910000000001")
    db.add(u)
    await db.commit()
    return u.id, {"Authorization": f"Bearer {create_token(u.id, 'STUDENT', 'access', has_phone=True)}"}


async def _counts(db) -> tuple:
    from sqlalchemy import func, select

    from app.models.course import Course, Lesson, Quiz, Section
    from app.models.lab import Lab

    return tuple([await db.scalar(select(func.count()).select_from(m)) for m in (Course, Section, Lesson, Quiz, Lab)])


def test_token_admin_create_rotate_revoke_and_401s(env):
    async def go():
        from sqlalchemy import delete, select

        from app.database import AsyncSessionLocal
        from app.models.service_token import ServiceToken
        from app.models.user import User

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            student_id = None
            try:
                async with _client() as client:
                    # Admin only.
                    assert (await client.get(ADMIN)).status_code == 401
                    student_id, s_auth = await _student(db)
                    assert (await client.get(ADMIN, headers=s_auth)).status_code == 403
                    assert (await client.post(f"{ADMIN}/content", headers=s_auth)).status_code == 403
                    assert (await client.delete(f"{ADMIN}/content", headers=s_auth)).status_code == 403
                    assert (await client.post(f"{ADMIN}/nope", headers=auth)).status_code == 404

                    r = await client.get(ADMIN, headers=auth)
                    assert r.status_code == 200
                    assert r.json() == [{"scope": "content", "label": "Content library (wm-content)", "has_token": False, "hint": None,
                                         "created_at": None, "created_by_name": None, "last_used_at": None}]

                    # No token set: everything is refused, with or without a header.
                    for headers in ({}, {"X-Content-Token": "wmc_guess"}, {"X-Content-Token": ""}):
                        r = await client.get(f"{BASE}/courses", headers=headers)
                        assert r.status_code == 401 and r.json() == {"detail": "Bad content token"}

                    r = await client.post(f"{ADMIN}/content", headers=auth)
                    assert r.status_code == 200, r.text
                    body = r.json()
                    token = body["token"]
                    assert token.startswith("wmc_") and len(token) > 40
                    assert body["hint"] == token[-4:] and body["has_token"] and body["created_by_name"] == "Studio Admin"
                    assert body["last_used_at"] is None
                    row = await db.scalar(select(ServiceToken).where(ServiceToken.scope == "content"))
                    assert row.token_hash == hashlib.sha256(token.encode()).hexdigest() and row.created_by == admin.id
                    listed = (await client.get(ADMIN, headers=auth)).json()[0]
                    assert "token" not in listed and "token_hash" not in listed and listed["hint"] == token[-4:]

                    tok = {"X-Content-Token": token}
                    assert (await client.get(f"{BASE}/courses", headers=tok)).status_code == 200
                    assert (await client.get(f"{BASE}/courses", headers={"X-Content-Token": token + "x"})).status_code == 401
                    assert (await client.get(f"{BASE}/courses", headers={"X-Pipeline-Token": token})).status_code == 401
                    listed = (await client.get(ADMIN, headers=auth)).json()[0]
                    assert listed["last_used_at"] is not None

                    # The video pipeline token never opens the content library (its own header or this one).
                    r = await client.post("/api/admin/course-studio/pipeline-token", headers=auth)
                    assert r.status_code == 200, r.text
                    pipe = r.json()["token"]
                    for headers in ({"X-Content-Token": pipe}, {"X-Pipeline-Token": pipe}):
                        assert (await client.get(f"{BASE}/courses", headers=headers)).status_code == 401
                        r = await client.post(f"{BASE}/courses/x-course/import", headers=headers, json={"bundle": {}})
                        assert r.status_code == 401
                    # ...and the content token doesn't open the video pipeline.
                    assert (await client.get("/api/video-pipeline/status", headers={"X-Pipeline-Token": token})).status_code == 401

                    # A new token replaces the old one straight away; still one row.
                    r = await client.post(f"{ADMIN}/content", headers=auth)
                    token2 = r.json()["token"]
                    assert token2 != token and r.json()["last_used_at"] is None
                    assert (await client.get(f"{BASE}/courses", headers=tok)).status_code == 401
                    assert (await client.get(f"{BASE}/courses", headers={"X-Content-Token": token2})).status_code == 200
                    assert len((await db.scalars(select(ServiceToken))).all()) == 1

                    # Revoked: nothing works, straight away.
                    assert (await client.delete(f"{ADMIN}/content", headers=auth)).status_code == 204
                    assert (await client.get(f"{BASE}/courses", headers={"X-Content-Token": token2})).status_code == 401
                    assert (await client.get(f"{BASE}/courses/x/ids", headers={"X-Content-Token": token2})).status_code == 401
                    assert (await client.get(ADMIN, headers=auth)).json()[0]["has_token"] is False
                    assert (await client.delete(f"{ADMIN}/content", headers=auth)).status_code == 204  # idempotent
            finally:
                if student_id:
                    await db.rollback()
                    await db.execute(delete(User).where(User.id == student_id))
                    await db.commit()
                await _finish(db, admin)

    run(go)


async def _lab_video_flags(db, slug, lab_id, client, tok):
    """/ids tells the sync which labs already have a video (LV-04)."""
    from datetime import datetime, timezone

    from sqlalchemy import delete

    from app.config import get_settings
    from app.models.lab import Lab, LabVideoTrack
    from app.services import storage
    from tests.test_course_studio_db import FAKE_CONN

    settings = get_settings()
    old_conn = settings.azure_storage_connection_string
    settings.azure_storage_connection_string = FAKE_CONN
    key = f"{slug}.lab-01-1"
    try:
        lab = await db.get(Lab, lab_id)
        lab.video_url = "https://www.youtube.com/watch?v=abcdefghijk"
        await db.commit()
        r = await client.get(f"{BASE}/courses/{slug}/ids", headers=tok)
        assert r.json()["lab_videos"][key] == {"video": True, "pipeline": False, "hi": False}
        lab = await db.get(Lab, lab_id)
        lab.video_url = storage.blob_public_url(f"video-pipeline/labs/{lab_id}/{uuid.uuid4()}.mp4")
        db.add(LabVideoTrack(lab_id=lab_id, lang="hi", video_url="https://x/hi.mp4", attached_at=datetime.now(timezone.utc)))
        await db.commit()
        r = await client.get(f"{BASE}/courses/{slug}/ids", headers=tok)
        assert r.json()["lab_videos"][key] == {"video": True, "pipeline": True, "hi": True}
    finally:
        settings.azure_storage_connection_string = old_conn
        await db.rollback()
        await db.execute(delete(LabVideoTrack).where(LabVideoTrack.lab_id == lab_id))
        lab = await db.get(Lab, lab_id)
        lab.video_url = None
        await db.commit()


async def _video_flags(db, slug, mapping, client, tok):
    """/ids tells the renderer sync which lessons already have an English video (and whether it is the
    pipeline's own upload), a Hindi track, or a live claim."""
    from datetime import datetime, timedelta, timezone

    from sqlalchemy import delete

    from app.config import get_settings
    from app.models.course import Lesson, LessonVideoTrack
    from app.models.course_studio import VideoPipelineLesson
    from app.services import storage
    from tests.test_course_studio_db import FAKE_CONN

    settings = get_settings()
    old_conn = settings.azure_storage_connection_string
    settings.azure_storage_connection_string = FAKE_CONN
    lesson_ids = [uuid.UUID(v) for v in mapping.values()]
    try:
        own, other, claimed = (uuid.UUID(mapping[k]) for k in (f"{slug}.01", "core-cicd.01", "gh-actions.03"))
        now = datetime.now(timezone.utc)
        (await db.get(Lesson, own)).video_url = storage.blob_public_url(f"video-pipeline/{own}/{uuid.uuid4()}.mp4")
        (await db.get(Lesson, other)).video_url = "https://www.youtube.com/watch?v=abcdefghijk"
        db.add(LessonVideoTrack(lesson_id=own, lang="hi", video_url="https://x/hi.mp4", attached_at=now))
        db.add(LessonVideoTrack(lesson_id=other, lang="hi", video_url=None))  # only an upload link: no track yet
        db.add(LessonVideoTrack(lesson_id=claimed, lang="hi", video_url="  "))  # blank: no track either
        db.add(VideoPipelineLesson(lesson_id=claimed, claimed_at=now, status="claimed", updated_at=now))
        db.add(VideoPipelineLesson(lesson_id=own, claimed_at=now - timedelta(days=8), status="blob", updated_at=now))
        await db.commit()
        r = await client.get(f"{BASE}/courses/{slug}/ids", headers=tok)
        assert r.status_code == 200, r.text
        assert r.json()["videos"] == {
            f"{slug}.01": {"video": True, "pipeline": True, "hi": True, "claimed": False},
            "core-cicd.01": {"video": True, "pipeline": False, "hi": False, "claimed": False},
            "gh-actions.03": {"video": False, "pipeline": False, "hi": False, "claimed": True},
        }
        # a lapsed claim isn't live
        (await db.get(VideoPipelineLesson, claimed)).claimed_at = now - timedelta(days=8)
        await db.commit()
        r = await client.get(f"{BASE}/courses/{slug}/ids", headers=tok)
        assert r.json()["videos"]["gh-actions.03"]["claimed"] is False
    finally:
        settings.azure_storage_connection_string = old_conn
        # put the lessons back as they were, so the re-import below sees what it made
        await db.rollback()
        await db.execute(delete(LessonVideoTrack).where(LessonVideoTrack.lesson_id.in_(lesson_ids)))
        await db.execute(delete(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id.in_(lesson_ids)))
        for lid in lesson_ids:
            (await db.get(Lesson, lid)).video_url = None
        await db.commit()


def test_import_dry_run_real_run_ids_and_errors(env):
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            slug = f"cl-{uuid.uuid4().hex[:10]}"
            try:
                async with _client() as client:
                    tok = {"X-Content-Token": (await client.post(f"{ADMIN}/content", headers=auth)).json()["token"]}
                    url = f"{BASE}/courses/{slug}/import"

                    # Bundle problems: 422 with the list, nothing changed.
                    before = await _counts(db)
                    bad = _bundle(slug)
                    bad["version"] = 2
                    bad["sections"][0]["lessons"][0]["minutes"] = 0
                    r = await client.post(url, headers=tok, json={"bundle": bad, "dry_run": False})
                    assert r.status_code == 422
                    problems = r.json()["detail"]["problems"]
                    assert "version must be 1" in problems and any("minutes must be 1 to 60" in p for p in problems)
                    # the slug in the path must be the bundle's
                    r = await client.post(f"{BASE}/courses/other-{slug}/import", headers=tok, json={"bundle": _bundle(slug), "dry_run": False})
                    assert r.status_code == 422 and any("expected" in p for p in r.json()["detail"]["problems"])
                    # a bundle of the wrong shape is a 422 too, not a crash
                    r = await client.post(url, headers=tok, json={"bundle": {"version": 1, "slug": slug, "title": "T", "sections": [{"title": "S", "lessons": "x"}]}})
                    assert r.status_code == 422
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "clear_progress": True})
                    assert r.status_code == 422  # clear_progress needs replace
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "rebuild_published": True})
                    assert r.status_code == 422  # rebuild_published needs replace (OC3)
                    assert (await client.post(f"{BASE}/courses/Bad%20Slug/import", headers=tok, json={"bundle": {}})).status_code == 422
                    assert await _counts(db) == before

                    # Dry run (the default): the full report, nothing changed.
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug)})
                    assert r.status_code == 200, r.text
                    out = r.json()
                    assert out["ok"] and out["dry_run"] and out["created"]
                    assert out["stats"]["course created"] == 1 and out["stats"]["lessons new"] == 3
                    assert any(line.startswith(f"would import {slug}") for line in out["log"])
                    assert set(out["mapping"]) == {f"{slug}.01", "core-cicd.01", "gh-actions.03"}
                    assert await _counts(db) == before
                    assert await _structure(db, slug) is None
                    assert (await client.get(f"{BASE}/courses/{slug}/ids", headers=tok)).status_code == 404

                    # The real import: a coming-soon course, ids that match the mapping.
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "dry_run": False})
                    assert r.status_code == 200, r.text
                    out = r.json()
                    assert out["created"] and not out["dry_run"]
                    assert any(line.startswith(f"created {slug} (COMING_SOON)") for line in out["log"])
                    c = await _structure(db, slug)
                    assert c.status == CourseStatus.COMING_SOON and c.title == "CI/CD Test Course"
                    assert [s.title for s in c.sections] == ["Start here", "Going further"]
                    welcome = c.sections[0].lesson_links[0].lesson
                    assert welcome.key == f"{slug}.01" and out["mapping"][f"{slug}.01"] == str(welcome.id)

                    r = await client.get(f"{BASE}/courses/{slug}/ids", headers=tok)
                    assert r.status_code == 200
                    ids = r.json()
                    assert ids["slug"] == slug
                    assert ids["lessons"] == out["mapping"]
                    lab = c.lab_attachments[0].lab
                    assert ids["labs"] == {f"{slug}.lab-01-1": str(lab.id)}
                    # LV-04: what each lab already has (nothing yet), then its own pipeline video and a Hindi track
                    assert ids["lab_videos"] == {f"{slug}.lab-01-1": {"video": False, "pipeline": False, "hi": False}}
                    await _lab_video_flags(db, slug, lab.id, client, tok)
                    # P10-13: status and what each lesson already has (nothing yet)
                    assert ids["status"] == "COMING_SOON"
                    nothing = {"video": False, "pipeline": False, "hi": False, "claimed": False}
                    assert ids["videos"] == {k: nothing for k in out["mapping"]}
                    await _video_flags(db, slug, out["mapping"], client, tok)

                    r = await client.get(f"{BASE}/courses", headers=tok)
                    mine = [x for x in r.json() if x["slug"] == slug]
                    assert mine == [{"slug": slug, "title": "CI/CD Test Course", "status": "COMING_SOON", "sections": 2,
                                     "lessons": 3, "keyed_lessons": 3, "labs": 1}]

                    # Re-running is idempotent: same ids.
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "dry_run": False})
                    assert r.status_code == 200 and not r.json()["created"] and r.json()["mapping"] == out["mapping"]
            finally:
                await _finish(db, admin)

    run(go)


def test_import_replace_backs_up_and_refusals_are_409(env):
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            slug = f"cl-{uuid.uuid4().hex[:10]}"
            try:
                async with _client() as client:
                    tok = {"X-Content-Token": (await client.post(f"{ADMIN}/content", headers=auth)).json()["token"]}
                    url = f"{BASE}/courses/{slug}/import"
                    assert (await client.post(url, headers=tok, json={"bundle": _bundle(slug), "dry_run": False})).status_code == 200

                    smaller = _bundle(slug)
                    smaller["sections"] = smaller["sections"][:1]
                    # dry run of a replace: says what would go, no backup, nothing removed
                    r = await client.post(url, headers=tok, json={"bundle": smaller, "replace": True})
                    assert r.status_code == 200, r.text
                    assert r.json()["stats"].get("removed sections") == 1
                    assert any("would back up" in line for line in r.json()["log"])
                    assert env == {}
                    assert len((await _structure(db, slug)).sections) == 2

                    r = await client.post(url, headers=tok, json={"bundle": smaller, "replace": True, "dry_run": False})
                    assert r.status_code == 200, r.text
                    assert len(env) == 1 and next(iter(env)).startswith(f"course-backups/{slug}-")
                    assert any(line.startswith("backup: course-backups/") for line in r.json()["log"])
                    assert [s.title for s in (await _structure(db, slug)).sections] == ["Start here"]

                    # A published course refuses --replace: 409, nothing changed.
                    c = await _structure(db, slug)
                    c.status = CourseStatus.PUBLISHED
                    await db.commit()
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "replace": True, "dry_run": False})
                    assert r.status_code == 409 and "PUBLISHED" in r.json()["detail"]["message"]
                    assert [s.title for s in (await _structure(db, slug)).sections] == ["Start here"]
                    assert len(env) == 1
                    # OC3: with rebuild_published the same replace runs on the Published course (a dry run here)
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "replace": True,
                                                                  "rebuild_published": True, "dry_run": True})
                    assert r.status_code == 200, r.text
                    assert [s.title for s in (await _structure(db, slug)).sections] == ["Start here"]
                    assert len(env) == 1

                    # A published course is updated in place without replace (owner 19 Dec, "safe auto-update"):
                    # the missing section comes back, nothing is removed, and it stays Published.
                    c = await _structure(db, slug)
                    c.status = CourseStatus.PUBLISHED
                    await db.commit()
                    r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "dry_run": False})
                    assert r.status_code == 200, r.text
                    db.expire_all()
                    c = await _structure(db, slug)
                    assert c.status == CourseStatus.PUBLISHED and len(c.sections) == 2
                    r = await client.post(url, headers=tok, json={"bundle": smaller, "dry_run": False})
                    assert r.status_code == 200, r.text
                    db.expire_all()
                    assert len((await _structure(db, slug)).sections) == 2  # left in place, not removed

                    # Draft and archived courses are refused even without replace (review M1), and their status
                    # never flips to Coming soon.
                    for st in (CourseStatus.DRAFT, CourseStatus.ARCHIVED):
                        c = await _structure(db, slug)
                        c.status = st
                        await db.commit()
                        r = await client.post(url, headers=tok, json={"bundle": _bundle(slug), "dry_run": False})
                        assert r.status_code == 409, (st, r.text)
                        assert "only creates new courses" in r.json()["detail"]["message"]
                        db.expire_all()
                        c = await _structure(db, slug)
                        assert c.status == st and len(c.sections) == 2

                    # Wrong types are a 422 before anything runs (review L2), and a failing dry run logs nothing.
                    from sqlalchemy import func, select

                    from app.models.error_log import AppErrorLog

                    before = await db.scalar(select(func.count()).select_from(AppErrorLog))
                    for broken in ({"page": ["x"]}, {"page": {"description": 5}}, {"title": ["x"]}):
                        b = {**_bundle(slug), **broken}
                        r = await client.post(url, headers=tok, json={"bundle": b})
                        assert r.status_code == 422, (broken, r.text)
                    assert await db.scalar(select(func.count()).select_from(AppErrorLog)) == before
            finally:
                await _finish(db, admin)

    run(go)


def test_azure_import_adds_and_updates_only(env, monkeypatch):
    """Azure Foundation through the API (owner 19 Dec, "safe auto-update"): build-azure's three files; a dry run
    changes nothing; a real run updates in place and leaves labs that are not in the files; draft courses,
    replace and bad files are refused."""

    async def go():
        from sqlalchemy import delete, select

        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson
        from app.models.lab import CourseLabAttachment, Lab
        from app.scripts import update_azure_foundation as az
        from tests.test_update_azure_foundation_db import PAGE, _lab, _quiz

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            slug = f"az-{uuid.uuid4().hex[:10]}"
            monkeypatch.setattr(az, "SLUG", slug)
            try:
                c = Course(title="Azure Test", slug=slug, status=CourseStatus.PUBLISHED, instructor_id=admin.id,
                           highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
                db.add(c)
                await db.flush()
                s = Section(course_id=c.id, title="Networking", order=0)
                db.add(s)
                await db.flush()
                for i, t in enumerate(["VNets", "NSGs"]):
                    lesson = Lesson(instructor_id=admin.id, title=t, type=LessonType.TEXT)
                    db.add(lesson)
                    await db.flush()
                    db.add(SectionLesson(section_id=s.id, lesson_id=lesson.id, order=i))
                old = Lab(instructor_id=admin.id, title="Lab: Old one")
                db.add(old)
                await db.flush()
                db.add(CourseLabAttachment(course_id=c.id, lab_id=old.id, section_id=s.id, order=9))
                await db.commit()
                old_id, course_id, section_id = old.id, c.id, s.id

                page = {**PAGE, "tools": ["Azure Portal"]}
                files = {"page.json": page, "quizzes.json": {"Networking": _quiz()},
                         "labs.json": {"Networking": [_lab("net-1", "Lab: Build the network", 1)]}}

                async def attached() -> list[str]:
                    db.expire_all()
                    rows = await db.scalars(select(Lab.title).join(CourseLabAttachment, CourseLabAttachment.lab_id == Lab.id)
                                            .where(CourseLabAttachment.course_id == course_id).order_by(Lab.title))
                    return list(rows)

                async with _client() as client:
                    tok = {"X-Content-Token": (await client.post(f"{ADMIN}/content", headers=auth)).json()["token"]}
                    url = f"{BASE}/courses/{slug}/import"

                    r = await client.post(url, headers=tok, json={"bundle": files})
                    assert r.status_code == 200, r.text
                    assert r.json()["dry_run"] and r.json()["stats"]["labs new"] == 1
                    assert await attached() == ["Lab: Old one"]  # the dry run changed nothing

                    r = await client.post(url, headers=tok, json={"bundle": files, "dry_run": False})
                    assert r.status_code == 200, r.text
                    assert r.json()["stats"]["labs not in the files, left as they are"] == 1
                    assert await attached() == ["Lab: Build the network", "Lab: Old one"]
                    assert await db.get(Lab, old_id) is not None
                    assert (await db.get(Course, course_id)).status == CourseStatus.PUBLISHED
                    assert env == {}  # no icon or cover uploads through the API

                    r = await client.post(url, headers=tok, json={"bundle": files, "replace": True, "dry_run": False})
                    assert r.status_code == 409

                    # the lab left in place sits after the listed lab, and the quiz is last
                    db.expire_all()
                    rows = (await db.execute(
                        select(Lab.title, CourseLabAttachment.order).join(CourseLabAttachment, CourseLabAttachment.lab_id == Lab.id)
                        .where(CourseLabAttachment.course_id == course_id))).all()
                    orders = dict(rows)
                    assert orders["Lab: Old one"] > orders["Lab: Build the network"]
                    from app.models.course import SectionQuiz
                    quiz_order = await db.scalar(select(SectionQuiz.order).where(SectionQuiz.section_id == section_id))
                    assert quiz_order > orders["Lab: Old one"]

                    # a quiz learners have attempted keeps its questions on a published course
                    from app.models.course import QuizQuestion
                    from app.models.quiz_attempt import QuizAttempt
                    quiz_id = await db.scalar(select(SectionQuiz.quiz_id).where(SectionQuiz.section_id == section_id))
                    db.add(QuizAttempt(user_id=admin.id, quiz_id=quiz_id, course_id=course_id, score=1, total=10, passed=False, answers=[]))
                    await db.commit()
                    changed = _quiz()
                    changed[0] = {**changed[0], "prompt": "A different question?"}
                    r = await client.post(url, headers=tok, json={"bundle": {**files, "quizzes.json": {"Networking": changed}},
                                                                  "dry_run": False})
                    assert r.status_code == 200, r.text
                    assert r.json()["stats"]["quizzes with attempts left as they are"] == 1
                    db.expire_all()
                    first = await db.scalar(select(QuizQuestion.prompt).where(QuizQuestion.quiz_id == quiz_id, QuizQuestion.order == 0))
                    assert first == _quiz()[0]["prompt"]
                    await db.execute(delete(QuizAttempt).where(QuizAttempt.quiz_id == quiz_id))
                    await db.commit()

                    bad = {**files, "quizzes.json": {"Networking": _quiz()[:9]}}
                    r = await client.post(url, headers=tok, json={"bundle": bad})
                    assert r.status_code == 422 and "10 questions" in r.text
                    r = await client.post(url, headers=tok, json={"bundle": {"page.json": page}})
                    assert r.status_code == 422
                    for broken in ({"description": ""}, {"highlights": "text"}, {"tools": []}, {"seo_title": "x" * 300}):
                        r = await client.post(url, headers=tok, json={"bundle": {**files, "page.json": {**page, **broken}}})
                        assert r.status_code == 422, broken

                    c = await db.get(Course, course_id)
                    c.status = CourseStatus.DRAFT
                    await db.commit()
                    r = await client.post(url, headers=tok, json={"bundle": files, "dry_run": False})
                    assert r.status_code == 409 and "DRAFT" in r.json()["detail"]["message"].upper()
            finally:
                await _finish(db, admin)

    run(go)
