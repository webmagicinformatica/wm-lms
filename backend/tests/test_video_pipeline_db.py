"""End-to-end tests for the Phase 8d video pipeline API (docs/course-studio.md
"Video pipeline (8d)") against Postgres: the pipeline token (none, wrong,
replaced, revoked), the claim queue (order, text and video filters, 7-day
hold, release, SKIP LOCKED, concurrent claims), Blob upload links and attach,
YouTube attach (deleting the Blob copy), the 409s on lessons that already
have a video, captions for pipeline Blob videos, empty courses and outline
import, and the status numbers. Blob Storage is faked; nothing leaves the
machine, and no AI is involved (the studio stays switched off throughout).

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5439/lms_test \\
        .venv/bin/python -m pytest tests/test_video_pipeline_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import asyncio
import hashlib
import os
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import parse_qs, urlsplit

import pytest

from tests.test_course_studio_db import FAKE_CONN, _cleanup, _setup, run

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

BASE = "/api/video-pipeline"
ADMIN = "/api/admin/course-studio"
LONG = "<h2>Overview</h2><p>" + "Packets move between routers hop by hop until they reach the destination. " * 4 + "</p>"
SHORT = "<p>Coming soon.</p>"


@pytest.fixture
def pipe(monkeypatch):
    from azure.core.exceptions import ResourceNotFoundError

    from app.config import get_settings
    from app.core import rate_limit
    from app.services import storage

    monkeypatch.setattr(get_settings(), "azure_storage_connection_string", FAKE_CONN)
    monkeypatch.setattr(rate_limit, "_buckets", {})
    deleted: list[str] = []
    missing: set[str] = set()

    def fake_delete(name):
        deleted.append(name)
        if name in missing:
            raise ResourceNotFoundError("gone")

    monkeypatch.setattr(storage, "delete_blob", fake_delete)
    # Uploaded blobs as Azure would report them: name -> (size, content type);
    # anything not listed looks like a good MP4.
    uploaded: dict[str, tuple[int, str]] = {}
    absent: set[str] = set()

    def fake_props(name):
        if name in absent:
            raise ResourceNotFoundError("no such blob")
        size, ctype = uploaded.get(name, (123456, "video/mp4"))
        return type("Props", (), {"size": size, "content_settings": type("CS", (), {"content_type": ctype})()})()

    monkeypatch.setattr(storage, "get_blob_properties", fake_props)
    return type("Pipe", (), {"deleted": deleted, "missing": missing, "uploaded": uploaded, "absent": absent})


async def _start(db):
    """Admin + studio settings with the studio switched OFF (the pipeline
    must work regardless)."""
    from app.services.course_studio.settings import get_studio_settings

    admin, auth = await _setup(db)
    s = await get_studio_settings(db)
    admin_id = admin.id
    s.enabled = False
    await db.commit()
    # A plain holder: the ORM object expires on every commit.
    return type("Admin", (), {"id": admin_id}), auth


async def _course(db, admin, status, *, title=None, lessons=(), created_at=None):
    """A course with one section per entry of `lessons` (a list of
    (title, body, video_url) tuples per section)."""
    from app.models.course import Course, Lesson, LessonType, Section, SectionLesson, VideoProvider

    course = Course(
        title=title or f"Course {uuid.uuid4().hex[:6]}", slug=f"vp-{uuid.uuid4().hex[:12]}", status=status,
        instructor_id=admin.id, highlights=[], includes=[],
    )
    if created_at:
        course.created_at = created_at
    db.add(course)
    await db.flush()
    ids: list[list[uuid.UUID]] = []
    for si, sec in enumerate(lessons):
        section = Section(course_id=course.id, title=f"Section {si + 1}", order=si)
        db.add(section)
        await db.flush()
        sec_ids = []
        for pi, (ltitle, body, video) in enumerate(sec):
            lesson = Lesson(
                instructor_id=admin.id, title=ltitle, type=LessonType.VIDEO if video else LessonType.TEXT,
                body_content=body, video_url=video, video_provider=VideoProvider.YOUTUBE if video else None,
            )
            db.add(lesson)
            await db.flush()
            db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=pi * 2))
            sec_ids.append(lesson.id)
        ids.append(sec_ids)
    await db.commit()
    return course, ids


async def _token(client, auth):
    r = await client.post(f"{ADMIN}/pipeline-token", headers=auth)
    assert r.status_code == 200, r.text
    return {"X-Pipeline-Token": r.json()["token"]}


async def _finish(db, admin):
    from sqlalchemy import delete, select

    from app.models.course import Course
    from app.models.taxonomy import Category, Tag, course_tags

    await db.rollback()
    course_ids = list(await db.scalars(select(Course.id).where(Course.instructor_id == admin.id)))
    if course_ids:
        await db.execute(delete(course_tags).where(course_tags.c.course_id.in_(course_ids)))
        await db.execute(Course.__table__.update().where(Course.id.in_(course_ids)).values(category_id=None))
    await db.execute(delete(Tag).where(Tag.slug.like("vp-tag-%")))
    await db.execute(delete(Category).where(Category.slug.like("vp-cat-%")))
    await db.commit()
    await _cleanup(db, admin)


def _client():
    import httpx2 as httpx

    from app.main import app

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")


def test_token_auth_and_settings(pipe):
    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus
        from app.models.course_studio import CourseStudioSettings

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                async with _client() as client:
                    # No token configured: every request is refused, header or not.
                    for headers in ({}, {"X-Pipeline-Token": "wmp_guess"}):
                        r = await client.post(f"{BASE}/claim", headers=headers, json={})
                        assert r.status_code == 401 and r.json() == {"detail": "Bad pipeline token"}
                    assert (await client.get(f"{BASE}/status")).status_code == 401
                    assert (await client.post(f"{ADMIN}/pipeline-token")).status_code == 401  # admin only

                    s = (await client.get(f"{ADMIN}/settings", headers=auth)).json()
                    assert s["has_pipeline_token"] is False and s["pipeline_token_hint"] is None
                    assert s["pipeline_course_ids"] == []

                    tok = await _token(client, auth)
                    token = tok["X-Pipeline-Token"]
                    assert token.startswith("wmp_") and len(token) > 40
                    row = await db.get(CourseStudioSettings, 1)
                    await db.refresh(row)
                    assert row.pipeline_token_hash == hashlib.sha256(token.encode()).hexdigest()
                    assert token not in (row.pipeline_token_hash or "") and row.pipeline_token_hint == token[-4:]
                    s = (await client.get(f"{ADMIN}/settings", headers=auth)).json()
                    assert s["has_pipeline_token"] is True and s["pipeline_token_hint"] == token[-4:]
                    assert "token" not in s and "pipeline_token_hash" not in s

                    assert (await client.get(f"{BASE}/status", headers=tok)).status_code == 200
                    assert (await client.get(f"{BASE}/status", headers={"X-Pipeline-Token": token + "x"})).status_code == 401
                    assert (await client.get(f"{BASE}/status", headers={"X-Pipeline-Token": ""})).status_code == 401

                    # A new token replaces the old one straight away.
                    tok2 = await _token(client, auth)
                    assert tok2 != tok
                    assert (await client.get(f"{BASE}/status", headers=tok)).status_code == 401
                    assert (await client.get(f"{BASE}/status", headers=tok2)).status_code == 200

                    # Revoked: nothing works.
                    assert (await client.delete(f"{ADMIN}/pipeline-token", headers=auth)).status_code == 204
                    r = await client.get(f"{BASE}/status", headers=tok2)
                    assert r.status_code == 401 and r.json()["detail"] == "Bad pipeline token"
                    s = (await client.get(f"{ADMIN}/settings", headers=auth)).json()
                    assert s["has_pipeline_token"] is False and s["pipeline_token_hint"] is None

                    # Priority list: validated, saved, kept when omitted.
                    c1, _ = await _course(db, admin, CourseStatus.COMING_SOON)
                    c2, _ = await _course(db, admin, CourseStatus.DRAFT)
                    put = {k: v for k, v in s.items() if k not in ("provider_name",)}
                    r = await client.put(f"{ADMIN}/settings", headers=auth, json={**put, "pipeline_course_ids": [str(uuid.uuid4())]})
                    assert r.status_code == 422
                    r = await client.put(
                        f"{ADMIN}/settings", headers=auth,
                        json={**put, "pipeline_course_ids": [str(c2.id), str(c1.id), str(c2.id)]},
                    )
                    assert r.status_code == 200, r.text
                    assert r.json()["pipeline_course_ids"] == [str(c2.id), str(c1.id)]
                    put.pop("pipeline_course_ids")
                    put.pop("has_pipeline_token")
                    put.pop("pipeline_token_hint")
                    r = await client.put(f"{ADMIN}/settings", headers=auth, json=put)
                    assert r.json()["pipeline_course_ids"] == [str(c2.id), str(c1.id)]
                    r = await client.put(f"{ADMIN}/settings", headers=auth, json={**put, "pipeline_course_ids": []})
                    assert r.json()["pipeline_course_ids"] == []
                    # The studio stayed off the whole time.
                    assert r.json()["enabled"] is False
            finally:
                await _finish(db, admin)

    run(scenario)


def test_claim_order_hold_release_and_skip_locked(pipe):
    async def scenario():
        from sqlalchemy import select, update

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson
        from app.models.course_studio import VideoPipelineLesson
        from app.services.course_studio.html import html_to_text

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                t0 = datetime.now(UTC) - timedelta(days=30)
                huge = "<p>" + ("Routing tables map prefixes to next hops. " * 1000) + "</p>"
                published, (pub_ids,) = await _course(
                    db, admin, CourseStatus.PUBLISHED, created_at=t0, lessons=[[("P1", LONG, None)]]
                )
                draft, draft_ids = await _course(
                    db, admin, CourseStatus.DRAFT, created_at=t0 + timedelta(days=1),
                    lessons=[[("D1", LONG, None), ("D2", SHORT, None)], [("D3", huge, None)]],
                )
                soon_new, (soon_new_ids,) = await _course(
                    db, admin, CourseStatus.COMING_SOON, created_at=t0 + timedelta(days=3),
                    lessons=[[("N1", LONG, None)]],
                )
                soon_old, (soon_old_ids,) = await _course(
                    db, admin, CourseStatus.COMING_SOON, created_at=t0 + timedelta(days=2),
                    lessons=[[("O1", LONG, None), ("O2", LONG, "https://www.youtube.com/watch?v=abcdefghijk"), ("O3", LONG, None)]],
                )
                archived, (arch_ids,) = await _course(
                    db, admin, CourseStatus.ARCHIVED, lessons=[[("A1", LONG, None)]]
                )
                mine = {*pub_ids, *draft_ids[0], *draft_ids[1], *soon_new_ids, *soon_old_ids, *arch_ids}

                async with _client() as client:
                    tok = await _token(client, auth)
                    s = (await client.get(f"{ADMIN}/settings", headers=auth)).json()
                    put = {k: v for k, v in s.items() if k not in ("provider_name", "has_pipeline_token", "pipeline_token_hint")}
                    # The draft course first, by the admin's priority list.
                    r = await client.put(f"{ADMIN}/settings", headers=auth, json={**put, "pipeline_course_ids": [str(draft.id)]})
                    assert r.status_code == 200

                    assert (await client.post(f"{BASE}/claim", headers=tok, json={"limit": 0})).status_code == 422
                    assert (await client.post(f"{BASE}/claim", headers=tok, json={"limit": 51})).status_code == 422

                    # Skip locked: a lesson someone else holds a lock on is skipped, not waited for.
                    async with AsyncSessionLocal() as other:
                        await other.execute(select(Lesson.id).where(Lesson.id == soon_old_ids[0]).with_for_update())
                        r = await asyncio.wait_for(
                            client.post(f"{BASE}/claim", headers=tok, json={"limit": 50, "course_id": str(soon_old.id)}), 10
                        )
                        assert r.status_code == 200, r.text
                        assert [x["title"] for x in r.json()["lessons"]] == ["O3"]
                        await other.rollback()

                    r = await client.post(f"{BASE}/claim", headers=tok, json={"limit": 50})
                    assert r.status_code == 200, r.text
                    got = [x for x in r.json()["lessons"] if uuid.UUID(x["lesson_id"]) in mine]
                    # Priority (draft), then coming soon oldest first, then published.
                    # D2 is too short, O2 has a video, O3 is held, A1 is archived.
                    assert [x["title"] for x in got] == ["D1", "D3", "O1", "N1", "P1"]
                    d1, d3, o1 = got[0], got[1], got[2]
                    assert d1["course_id"] == str(draft.id) and d1["course_slug"] == draft.slug
                    assert d1["course_title"] == draft.title
                    assert d1["course_url"].endswith(f"/courses/{draft.slug}")
                    assert (d1["section_title"], d1["section_index"], d1["lesson_index"]) == ("Section 1", 1, 1)
                    assert (d3["section_title"], d3["section_index"], d3["lesson_index"]) == ("Section 2", 2, 1)
                    assert d1["prev_title"] is None and d1["next_title"] == "D2"
                    assert d3["prev_title"] == "D2" and d3["next_title"] is None
                    assert o1["prev_title"] is None and o1["next_title"] == "O2"
                    assert d1["text"] == html_to_text(LONG) and "<" not in d1["text"]
                    assert len(d3["text"]) == 30000
                    rows = {r.lesson_id: r for r in await db.scalars(select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id.in_(mine)))}
                    assert {str(k) for k in rows} == {x["lesson_id"] for x in got} | {str(soon_old_ids[2])}
                    assert all(r.status == "claimed" for r in rows.values())

                    # Claimed lessons are never handed out twice.
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"limit": 50})
                    assert not [x for x in r.json()["lessons"] if uuid.UUID(x["lesson_id"]) in mine]

                    # Release puts a lesson back; a never-claimed lesson is a 404.
                    assert (await client.post(f"{BASE}/lessons/{draft_ids[0][1]}/release", headers=tok)).status_code == 404
                    assert (await client.post(f"{BASE}/lessons/{uuid.uuid4()}/release", headers=tok)).status_code == 404
                    r = await client.post(f"{BASE}/lessons/{pub_ids[0]}/release", headers=tok)
                    assert r.status_code == 200 and r.json() == {"released": True}
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"limit": 50, "course_id": str(published.id)})
                    assert [x["title"] for x in r.json()["lessons"]] == ["P1"]

                    # A claim older than 7 days lapses.
                    await db.execute(
                        update(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == soon_new_ids[0])
                        .values(claimed_at=datetime.now(UTC) - timedelta(days=8))
                    )
                    await db.commit()
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"limit": 5})
                    assert [x["title"] for x in r.json()["lessons"] if uuid.UUID(x["lesson_id"]) in mine] == ["N1"]

                    # Two claims at once never share a lesson.
                    many, (many_ids,) = await _course(
                        db, admin, CourseStatus.COMING_SOON, lessons=[[(f"M{i}", LONG, None) for i in range(8)]]
                    )
                    body = {"limit": 5, "course_id": str(many.id)}
                    a, b = await asyncio.gather(
                        client.post(f"{BASE}/claim", headers=tok, json=body),
                        client.post(f"{BASE}/claim", headers=tok, json=body),
                    )
                    ids_a = {x["lesson_id"] for x in a.json()["lessons"]}
                    ids_b = {x["lesson_id"] for x in b.json()["lessons"]}
                    assert not ids_a & ids_b
                    assert len(ids_a | ids_b) == 8 and max(len(ids_a), len(ids_b)) == 5
            finally:
                await _finish(db, admin)

    run(scenario)


def test_upload_attach_blob_youtube_and_captions(pipe):
    async def scenario():
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson, LessonType, VideoProvider
        from app.models.course_studio import VideoPipelineLesson
        from app.schemas.course import LessonPublicRead
        from app.services import storage

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                course, (ids,) = await _course(
                    db, admin, CourseStatus.COMING_SOON,
                    lessons=[[("L1", LONG, None), ("L2", LONG, None), ("Manual", LONG, "https://www.youtube.com/watch?v=zzzzzzzzzzz")]],
                )
                l1, l2, manual = ids
                async with _client() as client:
                    tok = await _token(client, auth)
                    await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(course.id)})

                    assert (await client.post(f"{BASE}/lessons/{uuid.uuid4()}/upload", headers=tok)).status_code == 404
                    r = await client.post(f"{BASE}/lessons/{l1}/upload", headers=tok)
                    assert r.status_code == 200, r.text
                    up = r.json()
                    uid = up["upload_id"]
                    assert f"/video-pipeline/{l1}/{uid}.mp4?" in up["video_put_url"] and "sig=" in up["video_put_url"]
                    assert f"/video-pipeline/{l1}/{uid}.vtt?" in up["captions_put_url"]
                    assert f"/video-pipeline/{l1}/{uid}.chapters.vtt?" in up["chapters_put_url"] and "sig=" in up["chapters_put_url"]
                    expires = datetime.fromisoformat(up["expires_at"])
                    assert timedelta(hours=1, minutes=59) < expires - datetime.now(UTC) <= timedelta(hours=2)
                    row = await db.get(VideoPipelineLesson, l1)
                    await db.refresh(row)
                    assert str(row.upload_id) == uid

                    # Attach the Blob upload: only with this lesson's latest upload_id.
                    bad = {"source": "blob", "upload_id": str(uuid.uuid4())}
                    assert (await client.post(f"{BASE}/lessons/{l1}/attach", headers=tok, json=bad)).status_code == 409
                    r = await client.post(
                        f"{BASE}/lessons/{l1}/attach", headers=tok, json={"source": "blob", "upload_id": uid, "duration_seconds": 0}
                    )
                    assert r.status_code == 422
                    # The upload itself is checked: there, not empty, uploaded as video/mp4.
                    good = {"source": "blob", "upload_id": uid, "duration_seconds": 312}
                    mp4 = f"video-pipeline/{l1}/{uid}.mp4"
                    for setup in (
                        lambda: pipe.absent.add(mp4),
                        lambda: pipe.uploaded.__setitem__(mp4, (0, "video/mp4")),
                        lambda: pipe.uploaded.__setitem__(mp4, (5000, "text/html")),
                    ):
                        pipe.absent.clear()
                        pipe.uploaded.clear()
                        setup()
                        r = await client.post(f"{BASE}/lessons/{l1}/attach", headers=tok, json=good)
                        assert r.status_code == 409 and r.json()["detail"] == "The video wasn't uploaded.", r.text
                    pipe.absent.clear()
                    pipe.uploaded.clear()
                    unchanged = await db.get(Lesson, l1)
                    await db.refresh(unchanged)
                    assert unchanged.video_url is None and unchanged.type == LessonType.TEXT
                    r = await client.post(f"{BASE}/lessons/{l1}/attach", headers=tok, json=good)
                    assert r.status_code == 200, r.text
                    first_url = storage.blob_public_url(f"video-pipeline/{l1}/{uid}.mp4")
                    assert r.json() == {"attached": True, "video_url": first_url}
                    lesson = await db.get(Lesson, l1)
                    await db.refresh(lesson)
                    assert lesson.type == LessonType.VIDEO and lesson.video_provider == VideoProvider.S3
                    assert lesson.video_url == first_url and lesson.duration_seconds == 312
                    await db.refresh(row)
                    assert row.status == "blob" and row.attached_at is not None

                    # Captions + playback: signed links for pipeline Blob videos.
                    loaded = await db.scalar(
                        select(Lesson).where(Lesson.id == l1).options(selectinload(Lesson.resources))
                        .execution_options(populate_existing=True)
                    )
                    public = LessonPublicRead.from_lesson(loaded)
                    assert public.captions_url and f"/video-pipeline/{l1}/{uid}.vtt?" in public.captions_url
                    assert public.video_url.startswith(first_url + "?")
                    assert public.chapters_url and f"/video-pipeline/{l1}/{uid}.chapters.vtt?" in public.chapters_url
                    chap = storage.playable_chapters_url(first_url)
                    assert chap and f"/video-pipeline/{l1}/{uid}.chapters.vtt?" in chap and "sp=r" in chap
                    assert parse_qs(urlsplit(chap).query)["rsct"] == ["text/vtt"]
                    cap = storage.playable_captions_url(first_url)
                    assert cap and f"/video-pipeline/{l1}/{uid}.vtt?" in cap and "sp=r" in cap
                    play = storage.playable_video_url(first_url)
                    assert play.startswith(first_url + "?") and "sp=r" in play
                    # Read links force the served type, whatever was uploaded.
                    assert parse_qs(urlsplit(play).query)["rsct"] == ["video/mp4"]
                    assert parse_qs(urlsplit(cap).query)["rsct"] == ["text/vtt"]
                    assert storage.pipeline_video_blob(first_url, l1) == f"video-pipeline/{l1}/{uid}.mp4"
                    assert storage.pipeline_video_blob(first_url, l2) is None
                    account, container = first_url.split("/video-pipeline/")[0].rsplit("/", 1)
                    for bad_url in (
                        f"{account}/{container}/video-pipeline/{l1}/not-a-uuid.mp4",
                        f"{account}/{container}/video-pipeline/{l1}/{uid}.mp4?sv=1",
                        f"{account}/{container}/video-pipeline/{l1}/{uid}.webm",
                        f"{account}/{container}/video-pipeline/{l1}/x/{uid}.mp4",
                        f"{account}/{container}/backups/{l1}/{uid}.mp4",
                        f"{account}/other/video-pipeline/{l1}/{uid}.mp4",
                        f"https://evil.example/{container}/video-pipeline/{l1}/{uid}.mp4",
                        f"{account}/{container}/video-pipeline/{str(l1).upper()}/{uid}.mp4",
                    ):
                        assert storage.playable_captions_url(bad_url) is None, bad_url
                        assert storage.playable_chapters_url(bad_url) is None, bad_url
                        assert storage.playable_video_url(bad_url) == bad_url

                    # A re-render replaces our own Blob video (the old files are deleted).
                    r = await client.post(f"{BASE}/lessons/{l1}/upload", headers=tok)
                    assert r.status_code == 200
                    uid2 = r.json()["upload_id"]
                    pipe.missing.add(f"video-pipeline/{l1}/{uid}.vtt")  # a missing blob is fine
                    r = await client.post(f"{BASE}/lessons/{l1}/attach", headers=tok, json={"source": "blob", "upload_id": uid2})
                    assert r.status_code == 200
                    assert pipe.deleted == [
                        f"video-pipeline/{l1}/{uid}.mp4", f"video-pipeline/{l1}/{uid}.vtt", f"video-pipeline/{l1}/{uid}.chapters.vtt",
                    ]
                    await db.refresh(lesson)
                    assert lesson.duration_seconds == 312  # kept when not sent

                    # A new upload replaces an unattached earlier one: its files go.
                    pipe.deleted.clear()
                    uid3 = (await client.post(f"{BASE}/lessons/{l1}/upload", headers=tok)).json()["upload_id"]
                    assert pipe.deleted == []  # uid2 is the lesson's video: kept
                    uid4 = (await client.post(f"{BASE}/lessons/{l1}/upload", headers=tok)).json()["upload_id"]
                    assert pipe.deleted == [
                        f"video-pipeline/{l1}/{uid3}.mp4", f"video-pipeline/{l1}/{uid3}.vtt", f"video-pipeline/{l1}/{uid3}.chapters.vtt",
                    ]

                    # YouTube: the id is checked, then the Blob copy is deleted.
                    for yid in ("short", "abcdefghijk!", "abc defghij", "../../etc/pa"):
                        r = await client.post(f"{BASE}/lessons/{l1}/attach", headers=tok, json={"source": "youtube", "youtube_id": yid})
                        assert r.status_code == 422, yid
                    assert (await client.post(f"{BASE}/lessons/{l1}/attach", headers=tok, json={"source": "vimeo"})).status_code == 422
                    pipe.deleted.clear()
                    r = await client.post(
                        f"{BASE}/lessons/{l1}/attach", headers=tok, json={"source": "youtube", "youtube_id": "dQw4w9WgX-_", "duration_seconds": 300}
                    )
                    assert r.status_code == 200, r.text
                    assert r.json() == {"attached": True, "video_url": "https://www.youtube.com/watch?v=dQw4w9WgX-_"}
                    assert set(pipe.deleted) == {
                        f"video-pipeline/{l1}/{uid2}.mp4", f"video-pipeline/{l1}/{uid2}.vtt", f"video-pipeline/{l1}/{uid2}.chapters.vtt",
                        f"video-pipeline/{l1}/{uid4}.mp4", f"video-pipeline/{l1}/{uid4}.vtt", f"video-pipeline/{l1}/{uid4}.chapters.vtt",
                    }
                    await db.refresh(lesson)
                    assert lesson.video_provider == VideoProvider.YOUTUBE and lesson.duration_seconds == 300
                    assert storage.playable_captions_url(lesson.video_url) is None
                    assert storage.playable_chapters_url(lesson.video_url) is None
                    assert LessonPublicRead.from_lesson(
                        await db.scalar(select(Lesson).where(Lesson.id == l1).options(selectinload(Lesson.resources)))
                    ).chapters_url is None
                    await db.refresh(row)
                    assert row.status == "youtube" and row.youtube_id == "dQw4w9WgX-_"

                    # Now it has a video that isn't our Blob: no more uploads or attaches.
                    for path, body in (
                        ("upload", None),
                        ("attach", {"source": "blob", "upload_id": uid2}),
                        ("attach", {"source": "youtube", "youtube_id": "aaaaaaaaaaa"}),
                    ):
                        r = await client.post(f"{BASE}/lessons/{l1}/{path}", headers=tok, json=body)
                        assert r.status_code == 409 and r.json()["detail"] == "This lesson already has a video.", (path, r.text)
                    # A video staff added by hand is never touched.
                    for path, body in (("upload", None), ("attach", {"source": "youtube", "youtube_id": "aaaaaaaaaaa"})):
                        r = await client.post(f"{BASE}/lessons/{manual}/{path}", headers=tok, json=body)
                        assert r.status_code == 409
                    m = await db.get(Lesson, manual)
                    await db.refresh(m)
                    assert m.video_url == "https://www.youtube.com/watch?v=zzzzzzzzzzz"
                    r = await client.post(f"{BASE}/lessons/{l1}/release", headers=tok)
                    assert r.status_code == 409

                    # A lesson with no claim gets nothing: no upload, no Blob or YouTube attach.
                    async with AsyncSessionLocal() as fresh:
                        await fresh.execute(VideoPipelineLesson.__table__.delete().where(VideoPipelineLesson.lesson_id == l2))
                        await fresh.commit()
                    for path, body in (
                        ("upload", None),
                        ("attach", {"source": "blob", "upload_id": uid2}),
                        ("attach", {"source": "youtube", "youtube_id": "bbbbbbbbbbb"}),
                    ):
                        r = await client.post(f"{BASE}/lessons/{l2}/{path}", headers=tok, json=body)
                        assert r.status_code == 409 and "Claim this lesson first" in r.json()["detail"], (path, r.text)
                    assert await db.get(VideoPipelineLesson, l2) is None

                    st = (await client.get(f"{BASE}/status", headers=tok)).json()
                    assert st["attached_youtube"] >= 1
            finally:
                await _finish(db, admin)

    run(scenario)


def test_empty_courses_outline_import_and_status(pipe):
    async def scenario():
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload

        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson
        from app.models.taxonomy import Category, Tag

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                cat = Category(name="Cloud", slug=f"vp-cat-{uuid.uuid4().hex[:8]}")
                tag = Tag(name=f"Azure {uuid.uuid4().hex[:6]}", slug=f"vp-tag-{uuid.uuid4().hex[:8]}")
                db.add_all([cat, tag])
                await db.flush()
                empty, _ = await _course(db, admin, CourseStatus.COMING_SOON, title="Azure Foundation")
                empty = await db.scalar(
                    select(Course).where(Course.id == empty.id).execution_options(populate_existing=True)
                    .options(selectinload(Course.tags))
                )
                empty.category_id = cat.id
                empty.tags.append(tag)
                empty.who_this_is_for = ["New cloud engineers"]
                empty.learning_outcomes = ["Deploy a VM"]
                empty.description = None
                described, _ = await _course(db, admin, CourseStatus.DRAFT)
                described.description = "<p>Keep <strong>this</strong> text.</p>"
                published_empty, _ = await _course(db, admin, CourseStatus.PUBLISHED)
                full, _ = await _course(db, admin, CourseStatus.COMING_SOON, lessons=[[("X", LONG, None)]])
                await db.commit()

                async with _client() as client:
                    tok = await _token(client, auth)
                    r = await client.get(f"{BASE}/courses/empty", headers=tok)
                    assert r.status_code == 200
                    listed = {c["course_id"]: c for c in r.json()}
                    assert str(empty.id) in listed and str(described.id) in listed
                    assert str(published_empty.id) not in listed and str(full.id) not in listed
                    e = listed[str(empty.id)]
                    assert e["title"] == "Azure Foundation" and e["status"] == "COMING_SOON" and e["slug"] == empty.slug
                    assert e["category"] == "Cloud" and e["tags"] == [tag.name]
                    assert e["who_this_is_for"] == ["New cloud engineers"] and e["learning_outcomes"] == ["Deploy a VM"]
                    assert e["prerequisites"] == [] and e["description"] == ""
                    assert listed[str(described.id)]["description"] == "Keep this text."

                    before = (await client.get(f"{BASE}/status", headers=tok)).json()

                    outline = {
                        "description_markdown": "Learn **Azure** from zero.",
                        "sections": [
                            {"title": "  Getting started ", "lessons": [
                                {"title": "What Azure is", "body_markdown": "## Cloud\n\n" + "Azure rents computers by the minute. " * 10 + "\n\n<script>alert(1)</script>", "minutes": 6},
                                {"title": "Accounts", "body_markdown": "Short."},
                            ]},
                            {"title": "Compute", "lessons": [{"title": "Virtual machines", "body_markdown": "VMs.", "minutes": 120}]},
                        ],
                    }
                    url = f"{BASE}/courses/{empty.id}/outline"
                    for bad in (
                        {"sections": []},
                        {"sections": [{"title": "S", "lessons": []}]},
                        {"sections": [{"title": " ", "lessons": [{"title": "L", "body_markdown": "x"}]}]},
                        {"sections": [{"title": "S", "lessons": [{"title": "L", "body_markdown": "x", "minutes": 121}]}]},
                        {"sections": [{"title": "S" * 201, "lessons": [{"title": "L", "body_markdown": "x"}]}]},
                        {"sections": [{"title": "S", "lessons": [{"title": "L", "body_markdown": "x" * 60001}]}]},
                        {"sections": [{"title": f"S{i}", "lessons": [{"title": "L", "body_markdown": "x"}]} for i in range(41)]},
                        # 8 × 38 = 304 lessons: over the 300-lesson total.
                        {"sections": [
                            {"title": f"S{i}", "lessons": [{"title": f"L{j}", "body_markdown": "x"} for j in range(38)]}
                            for i in range(8)
                        ]},
                    ):
                        assert (await client.post(url, headers=tok, json=bad)).status_code == 422
                    assert (await client.post(f"{BASE}/courses/{uuid.uuid4()}/outline", headers=tok, json=outline)).status_code == 404

                    r = await client.post(url, headers=tok, json=outline)
                    assert r.status_code == 201, r.text
                    out = r.json()["sections"]
                    assert [s["title"] for s in out] == ["Getting started", "Compute"]
                    assert [len(s["lesson_ids"]) for s in out] == [2, 1]
                    sections = list(await db.scalars(select(Section).where(Section.course_id == empty.id).order_by(Section.order)))
                    assert [(s.title, s.order, str(s.id)) for s in sections] == [
                        ("Getting started", 0, out[0]["id"]), ("Compute", 1, out[1]["id"]),
                    ]
                    links = list(await db.scalars(
                        select(SectionLesson).where(SectionLesson.section_id == sections[0].id).order_by(SectionLesson.order)
                    ))
                    assert [(str(sl.lesson_id), sl.order) for sl in links] == [(out[0]["lesson_ids"][0], 0), (out[0]["lesson_ids"][1], 2)]
                    first = await db.get(Lesson, uuid.UUID(out[0]["lesson_ids"][0]))
                    assert first.type == LessonType.TEXT and first.instructor_id == empty.instructor_id
                    assert first.duration_seconds == 360 and first.title == "What Azure is"
                    assert first.body_content.startswith("<h2>Cloud</h2>") and "<script>" not in first.body_content
                    second = await db.get(Lesson, uuid.UUID(out[0]["lesson_ids"][1]))
                    assert second.duration_seconds is None
                    await db.refresh(empty)
                    assert empty.description == "<p>Learn <strong>Azure</strong> from zero.</p>"

                    # Not empty any more; published courses never take an outline.
                    r = await client.post(url, headers=tok, json=outline)
                    assert r.status_code == 409
                    r = await client.post(f"{BASE}/courses/{published_empty.id}/outline", headers=tok, json=outline)
                    assert r.status_code == 409
                    # An existing description is kept.
                    r = await client.post(f"{BASE}/courses/{described.id}/outline", headers=tok, json=outline)
                    assert r.status_code == 201
                    await db.refresh(described)
                    assert described.description == "<p>Keep <strong>this</strong> text.</p>"

                    listed = {c["course_id"] for c in (await client.get(f"{BASE}/courses/empty", headers=tok)).json()}
                    assert str(empty.id) not in listed and str(described.id) not in listed

                    # Status: the long imported lessons now wait for a video
                    # (one per import); two fewer empty courses.
                    after = (await client.get(f"{BASE}/status", headers=tok)).json()
                    assert set(after) == {"claimed", "attached_blob", "attached_youtube", "remaining_lessons", "empty_courses"}
                    assert after["remaining_lessons"] == before["remaining_lessons"] + 2
                    assert after["empty_courses"] == before["empty_courses"] - 2
                    claimed = (await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(empty.id)})).json()
                    assert [x["title"] for x in claimed["lessons"]] == ["What Azure is"]
                    after2 = (await client.get(f"{BASE}/status", headers=tok)).json()
                    assert after2["claimed"] == after["claimed"] + 1
                    assert after2["remaining_lessons"] == after["remaining_lessons"] - 1

                    # The admin view: the same numbers plus the course list.
                    adm = await client.get(f"{ADMIN}/pipeline-status", headers=auth)
                    assert adm.status_code == 200
                    body = adm.json()
                    assert {k: body[k] for k in after2} == after2
                    by_id = {c["id"]: c for c in body["courses"]}
                    assert by_id[str(empty.id)]["remaining_lessons"] == 0
                    assert by_id[str(described.id)]["remaining_lessons"] == 1
                    assert by_id[str(full.id)]["status"] == "COMING_SOON"
                    assert (await client.get(f"{ADMIN}/pipeline-status")).status_code == 401
            finally:
                await _finish(db, admin)

    run(scenario)


def test_claim_rules_shared_lessons_and_replace_window(pipe):
    async def scenario():
        from sqlalchemy import select, update

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson, LessonType, Section, SectionLesson
        from app.models.course_studio import VideoPipelineLesson

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                course, (ids,) = await _course(
                    db, admin, CourseStatus.COMING_SOON, lessons=[[("Shared", LONG, None), ("X", LONG, None), ("Y", LONG, None)]]
                )
                shared, x, y = ids
                archived, (arch_ids,) = await _course(db, admin, CourseStatus.ARCHIVED, lessons=[[("Old only", LONG, None)]])
                arch_section = await db.scalar(select(Section.id).where(Section.course_id == archived.id))
                db.add(SectionLesson(section_id=arch_section, lesson_id=shared, order=10))
                orphan = Lesson(instructor_id=admin.id, title="Nowhere", type=LessonType.TEXT, body_content=LONG)
                db.add(orphan)
                await db.commit()
                now = datetime.now(UTC)

                async with _client() as client:
                    tok = await _token(client, auth)
                    # A lesson also used in an archived course is never claimed.
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(course.id)})
                    assert [ls["title"] for ls in r.json()["lessons"]] == ["X", "Y"]
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(archived.id)})
                    assert r.json()["lessons"] == []

                    # Even with a claim row, a lesson outside the pipeline's courses can't take an upload.
                    for lid in (shared, arch_ids[0], orphan.id):
                        db.add(VideoPipelineLesson(lesson_id=lid, claimed_at=now, status="claimed"))
                    await db.commit()
                    for lid in (shared, arch_ids[0], orphan.id):
                        r = await client.post(f"{BASE}/lessons/{lid}/upload", headers=tok)
                        assert r.status_code == 409 and "coming-soon, draft or published" in r.json()["detail"], r.text

                    # Released or lapsed claims don't allow uploads; YouTube needs claimed or blob.
                    first_up = (await client.post(f"{BASE}/lessons/{y}/upload", headers=tok)).json()["upload_id"]
                    assert (await client.post(f"{BASE}/lessons/{y}/release", headers=tok)).status_code == 200
                    for path, body in (
                        ("upload", None),
                        ("attach", {"source": "blob", "upload_id": first_up}),
                        ("attach", {"source": "youtube", "youtube_id": "ccccccccccc"}),
                    ):
                        r = await client.post(f"{BASE}/lessons/{y}/{path}", headers=tok, json=body)
                        assert r.status_code == 409 and "Claim this lesson first" in r.json()["detail"], (path, r.text)
                    await db.execute(
                        update(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == x)
                        .values(claimed_at=now - timedelta(days=8))
                    )
                    await db.commit()
                    r = await client.post(f"{BASE}/lessons/{x}/upload", headers=tok)
                    assert r.status_code == 409 and "Claim this lesson first" in r.json()["detail"]

                    # Taking a claim again clears the old upload_id.
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(course.id)})
                    assert sorted(ls["title"] for ls in r.json()["lessons"]) == ["X", "Y"]
                    row = await db.get(VideoPipelineLesson, y)
                    await db.refresh(row)
                    assert row.status == "claimed" and row.upload_id is None

                    # Our own Blob video can be replaced for 3 days after attaching, not after.
                    up = (await client.post(f"{BASE}/lessons/{y}/upload", headers=tok)).json()["upload_id"]
                    r = await client.post(f"{BASE}/lessons/{y}/attach", headers=tok, json={"source": "blob", "upload_id": up})
                    assert r.status_code == 200, r.text
                    video_url = r.json()["video_url"]
                    assert (await client.post(f"{BASE}/lessons/{y}/upload", headers=tok)).status_code == 200
                    await db.execute(
                        update(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == y)
                        .values(attached_at=now - timedelta(days=4))
                    )
                    await db.commit()
                    await db.refresh(row)
                    for path, body in (
                        ("upload", None),
                        ("attach", {"source": "blob", "upload_id": str(row.upload_id)}),
                    ):
                        r = await client.post(f"{BASE}/lessons/{y}/{path}", headers=tok, json=body)
                        assert r.status_code == 409 and "more than 3 days ago" in r.json()["detail"], (path, r.text)
                    lesson = await db.get(Lesson, y)
                    await db.refresh(lesson)
                    assert lesson.video_url == video_url
                    # The one switch from our Blob video to YouTube works at any age, once.
                    r = await client.post(
                        f"{BASE}/lessons/{y}/attach", headers=tok, json={"source": "youtube", "youtube_id": "ddddddddddd"}
                    )
                    assert r.status_code == 200, r.text
                    await db.refresh(lesson)
                    assert lesson.video_url == "https://www.youtube.com/watch?v=ddddddddddd"
                    r = await client.post(
                        f"{BASE}/lessons/{y}/attach", headers=tok, json={"source": "youtube", "youtube_id": "eeeeeeeeeee"}
                    )
                    assert r.status_code == 409, r.text
                    await db.refresh(lesson)
                    assert lesson.video_url == "https://www.youtube.com/watch?v=ddddddddddd"
                    # And a lesson with a video is never claimed again.
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(course.id)})
                    assert [ls["title"] for ls in r.json()["lessons"]] == []
            finally:
                await _finish(db, admin)

    run(scenario)


def test_language_tracks_upload_attach_and_lesson_content(pipe):
    """Phase 9c: a Hindi version next to the lesson's own pipeline video."""

    async def scenario():
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson, LessonVideoTrack
        from app.schemas.course import LessonPublicRead
        from app.services import storage

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                course, ((l1, manual),) = await _course(
                    db, admin, CourseStatus.COMING_SOON,
                    lessons=[[("L1", LONG, None), ("Manual", LONG, "https://www.youtube.com/watch?v=zzzzzzzzzzz")]],
                )
                async with _client() as client:
                    tok = await _token(client, auth)
                    base = f"{BASE}/lessons/{l1}/tracks/hi"
                    # No token, unknown language, no English pipeline video yet, a lesson with someone else's video
                    assert (await client.post(f"{base}/upload")).status_code == 401
                    assert (await client.post(f"{BASE}/lessons/{l1}/tracks/xx/upload", headers=tok)).status_code == 404
                    r = await client.post(f"{base}/upload", headers=tok)
                    assert r.status_code == 409 and "English video comes first" in r.json()["detail"]
                    assert (await client.post(f"{BASE}/lessons/{manual}/tracks/hi/upload", headers=tok)).status_code == 409

                    # The English video goes in first, the usual way.
                    await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(course.id)})
                    en = (await client.post(f"{BASE}/lessons/{l1}/upload", headers=tok)).json()
                    r = await client.post(f"{BASE}/lessons/{l1}/attach", headers=tok, json={"source": "blob", "upload_id": en["upload_id"], "duration_seconds": 300})
                    assert r.status_code == 200, r.text

                    # Hindi: upload link, then attach with that upload_id only
                    up1 = (await client.post(f"{base}/upload", headers=tok)).json()
                    up2 = (await client.post(f"{base}/upload", headers=tok)).json()
                    assert f"/video-pipeline/{l1}/{up2['upload_id']}.mp4?" in up2["video_put_url"]
                    # the unused first link's files are cleaned up
                    assert f"video-pipeline/{l1}/{up1['upload_id']}.mp4" in pipe.deleted
                    stale = {"upload_id": up1["upload_id"], "duration_seconds": 320}
                    assert (await client.post(f"{base}/attach", headers=tok, json=stale)).status_code == 409
                    pipe.absent.add(f"video-pipeline/{l1}/{up2['upload_id']}.mp4")
                    good = {"upload_id": up2["upload_id"], "duration_seconds": 320}
                    assert (await client.post(f"{base}/attach", headers=tok, json=good)).status_code == 409
                    pipe.absent.clear()
                    r = await client.post(f"{base}/attach", headers=tok, json=good)
                    assert r.status_code == 200, r.text
                    hi_url = storage.blob_public_url(f"video-pipeline/{l1}/{up2['upload_id']}.mp4")
                    assert r.json()["video_url"] == hi_url

                    # The lesson's English video is untouched; content lists the Hindi track with signed links
                    loaded = await db.scalar(
                        select(Lesson).where(Lesson.id == l1).options(selectinload(Lesson.resources))
                        .execution_options(populate_existing=True)
                    )
                    assert loaded.video_url == storage.blob_public_url(f"video-pipeline/{l1}/{en['upload_id']}.mp4")
                    public = LessonPublicRead.from_lesson(loaded)
                    assert [(t.lang, t.label, t.duration_seconds) for t in public.video_tracks] == [("hi", "हिन्दी", 320)]
                    t = public.video_tracks[0]
                    assert t.video_url.startswith(hi_url + "?") and "sig=" in t.video_url
                    assert f"/video-pipeline/{l1}/{up2['upload_id']}.vtt?" in t.captions_url
                    assert f"/video-pipeline/{l1}/{up2['upload_id']}.chapters.vtt?" in t.chapters_url

                    # A re-render replaces the Hindi video and deletes the old files
                    up3 = (await client.post(f"{base}/upload", headers=tok)).json()
                    r = await client.post(f"{base}/attach", headers=tok, json={"upload_id": up3["upload_id"], "duration_seconds": 330})
                    assert r.status_code == 200
                    assert f"video-pipeline/{l1}/{up2['upload_id']}.mp4" in pipe.deleted
                    rows = list(await db.scalars(select(LessonVideoTrack).where(LessonVideoTrack.lesson_id == l1).execution_options(populate_existing=True)))
                    assert len(rows) == 1 and rows[0].duration_seconds == 330
                    # the English video's files were never deleted
                    assert not any(en["upload_id"] in d for d in pipe.deleted)
            finally:
                await _finish(db, admin)

    run(scenario)


async def _lab(db, admin, course_ids, *, video=None, provider=None, title="Lab"):
    """A lab attached to each course in `course_ids`."""
    from app.models.lab import CourseLabAttachment, Lab

    lab = Lab(instructor_id=admin.id, title=title, description="<p>Steps</p>", video_url=video, video_provider=provider)
    db.add(lab)
    await db.flush()
    for cid in course_ids:
        db.add(CourseLabAttachment(course_id=cid, lab_id=lab.id, order=0))
    await db.commit()
    return lab.id


def test_lab_videos_upload_attach_replace_and_tracks(pipe):
    """P9-30: a lab walkthrough (English, then Hindi) from the pipeline, with
    no claim: explicit lab ids, only labs without someone else's video, in
    courses the pipeline works on, replaceable for 3 days."""

    async def scenario():
        from sqlalchemy import select, update
        from sqlalchemy.orm import selectinload

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus
        from app.models.lab import Lab, LabVideoProvider, LabVideoTrack, VideoPipelineLab
        from app.schemas.lab import LabPublicRead
        from app.services import storage

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                course, _ = await _course(db, admin, CourseStatus.COMING_SOON)
                archived, _ = await _course(db, admin, CourseStatus.ARCHIVED)
                course_ids = [course.id, archived.id]
                lab = await _lab(db, admin, [course.id])
                manual = await _lab(
                    db, admin, [course.id], video="https://www.youtube.com/watch?v=zzzzzzzzzzz",
                    provider=LabVideoProvider.YOUTUBE,
                )
                shared = await _lab(db, admin, [course.id, archived.id])
                loose = await _lab(db, admin, [])
                async with _client() as client:
                    tok = await _token(client, auth)
                    base = f"{BASE}/labs/{lab}"
                    # Token needed; unknown lab; someone else's video; archived or no course
                    assert (await client.post(f"{base}/upload")).status_code == 401
                    assert (await client.post(f"{BASE}/labs/{uuid.uuid4()}/upload", headers=tok)).status_code == 404
                    r = await client.post(f"{BASE}/labs/{manual}/upload", headers=tok)
                    assert r.status_code == 409 and r.json()["detail"] == "This lab already has a video."
                    for other in (shared, loose):
                        r = await client.post(f"{BASE}/labs/{other}/upload", headers=tok)
                        assert r.status_code == 409 and "isn't attached only to" in r.json()["detail"]
                    # Hindi before English
                    r = await client.post(f"{base}/tracks/hi/upload", headers=tok)
                    assert r.status_code == 409 and "English video comes first" in r.json()["detail"]

                    # Upload links: no claim needed; a newer link replaces (and cleans up) the older one
                    up1 = (await client.post(f"{base}/upload", headers=tok)).json()
                    up2 = (await client.post(f"{base}/upload", headers=tok)).json()
                    for key, ext in (("video_put_url", "mp4"), ("captions_put_url", "vtt"), ("chapters_put_url", "chapters.vtt")):
                        assert f"/video-pipeline/labs/{lab}/{up2['upload_id']}.{ext}?" in up2[key]
                    assert f"video-pipeline/labs/{lab}/{up1['upload_id']}.mp4" in pipe.deleted
                    r = await client.post(f"{base}/attach", headers=tok, json={"upload_id": up1["upload_id"]})
                    assert r.status_code == 409 and "latest upload" in r.json()["detail"]
                    # The file must really be there, as video/mp4
                    pipe.uploaded[f"video-pipeline/labs/{lab}/{up2['upload_id']}.mp4"] = (100, "text/plain")
                    r = await client.post(f"{base}/attach", headers=tok, json={"upload_id": up2["upload_id"]})
                    assert r.status_code == 409 and r.json()["detail"] == "The video wasn't uploaded."
                    pipe.uploaded.clear()
                    # The lesson attach body works too ({source: "blob", ...}); YouTube isn't accepted for labs
                    bad = {"source": "youtube", "upload_id": up2["upload_id"]}
                    assert (await client.post(f"{base}/attach", headers=tok, json=bad)).status_code == 422
                    r = await client.post(f"{base}/attach", headers=tok, json={"source": "blob", "upload_id": up2["upload_id"], "duration_seconds": 412})
                    assert r.status_code == 200, r.text
                    en_url = storage.blob_public_url(f"video-pipeline/labs/{lab}/{up2['upload_id']}.mp4")
                    assert r.json() == {"attached": True, "video_url": en_url}
                    row = await db.get(Lab, lab, populate_existing=True)
                    assert (row.video_url, row.video_provider, row.duration_seconds) == (en_url, LabVideoProvider.S3, 412)

                    # Re-render within 3 days: replaces and deletes the old files
                    deleted_before = len(pipe.deleted)
                    up3 = (await client.post(f"{base}/upload", headers=tok)).json()
                    assert not any(up2["upload_id"] in d for d in pipe.deleted[deleted_before:])  # still playing
                    r = await client.post(f"{base}/attach", headers=tok, json={"upload_id": up3["upload_id"], "duration_seconds": 420})
                    assert r.status_code == 200
                    for ext in ("mp4", "vtt", "chapters.vtt"):
                        assert f"video-pipeline/labs/{lab}/{up2['upload_id']}.{ext}" in pipe.deleted
                    en_url = storage.blob_public_url(f"video-pipeline/labs/{lab}/{up3['upload_id']}.mp4")

                    # Hindi track
                    hbase = f"{base}/tracks/hi"
                    assert (await client.post(f"{base}/tracks/xx/upload", headers=tok)).status_code == 404
                    h1 = (await client.post(f"{hbase}/upload", headers=tok)).json()
                    assert f"/video-pipeline/labs/{lab}/{h1['upload_id']}.mp4?" in h1["video_put_url"]
                    h2 = (await client.post(f"{hbase}/upload", headers=tok)).json()
                    assert f"video-pipeline/labs/{lab}/{h1['upload_id']}.mp4" in pipe.deleted
                    assert (await client.post(f"{hbase}/attach", headers=tok, json={"upload_id": h1["upload_id"]})).status_code == 409
                    r = await client.post(f"{hbase}/attach", headers=tok, json={"upload_id": h2["upload_id"], "duration_seconds": 430})
                    assert r.status_code == 200, r.text
                    hi_url = storage.blob_public_url(f"video-pipeline/labs/{lab}/{h2['upload_id']}.mp4")
                    h3 = (await client.post(f"{hbase}/upload", headers=tok)).json()
                    r = await client.post(f"{hbase}/attach", headers=tok, json={"upload_id": h3["upload_id"], "duration_seconds": 431})
                    assert r.status_code == 200
                    assert f"video-pipeline/labs/{lab}/{h2['upload_id']}.mp4" in pipe.deleted
                    hi_url = storage.blob_public_url(f"video-pipeline/labs/{lab}/{h3['upload_id']}.mp4")
                    tracks = list(await db.scalars(select(LabVideoTrack).where(LabVideoTrack.lab_id == lab).execution_options(populate_existing=True)))
                    assert [(t.lang, t.duration_seconds, t.video_url) for t in tracks] == [("hi", 431, hi_url)]
                    assert not any(up3["upload_id"] in d for d in pipe.deleted)  # English never touched

                    # Learner content: signed links, captions, chapters and the Hindi track
                    loaded = await db.scalar(
                        select(Lab).where(Lab.id == lab).options(selectinload(Lab.resources), selectinload(Lab.video_tracks))
                        .execution_options(populate_existing=True)
                    )
                    public = LabPublicRead.from_lab(loaded)
                    assert public.video_url.startswith(en_url + "?") and "sig=" in public.video_url
                    assert f"/video-pipeline/labs/{lab}/{up3['upload_id']}.vtt?" in public.captions_url
                    assert f"/video-pipeline/labs/{lab}/{up3['upload_id']}.chapters.vtt?" in public.chapters_url
                    assert [(t.lang, t.label, t.duration_seconds) for t in public.video_tracks] == [("hi", "हिन्दी", 431)]
                    assert public.video_tracks[0].video_url.startswith(hi_url + "?")
                    assert loaded.video_languages == ["hi"]
                    # A YouTube lab passes through, with no captions/chapters/tracks
                    yt = LabPublicRead.from_lab(await db.scalar(
                        select(Lab).where(Lab.id == manual).options(selectinload(Lab.resources))
                    ))
                    assert yt.video_url == "https://www.youtube.com/watch?v=zzzzzzzzzzz"
                    assert (yt.captions_url, yt.chapters_url, yt.video_tracks) == (None, None, [])

                    # Admin form save with the URL unchanged keeps the pipeline video (provider S3, exact duration)
                    r = await client.patch(
                        f"/api/content/labs/{lab}", headers=auth,
                        json={"title": "Lab renamed", "video_url": en_url, "video_provider": "YOUTUBE", "duration_seconds": 420},
                    )
                    assert r.status_code == 200, r.text
                    assert r.json()["video_provider"] == "S3" and r.json()["duration_seconds"] == 420
                    r = await client.get(f"/api/content/labs/{lab}", headers=auth)
                    assert r.json()["video_languages"] == ["hi"]

                    # After 3 days the video is the lab's: no more replacing
                    await db.execute(
                        update(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab)
                        .values(attached_at=datetime.now(UTC) - timedelta(days=4))
                    )
                    await db.commit()
                    r = await client.post(f"{base}/upload", headers=tok)
                    assert r.status_code == 409 and "more than 3 days ago" in r.json()["detail"]
                    # ...but a Hindi track can still be replaced
                    assert (await client.post(f"{hbase}/upload", headers=tok)).status_code == 200
                    # An admin clears the video in the lab form: its files and the Hindi track go too
                    r = await client.patch(
                        f"/api/content/labs/{lab}", headers=auth,
                        json={"title": "Lab renamed", "video_url": None, "video_provider": None, "duration_seconds": 420},
                    )
                    assert r.status_code == 200, r.text
                    assert r.json()["video_url"] is None and r.json()["video_languages"] == []
                    assert not list(await db.scalars(select(LabVideoTrack).where(LabVideoTrack.lab_id == lab).execution_options(populate_existing=True)))
                    for name in (f"{up3['upload_id']}.mp4", f"{up3['upload_id']}.chapters.vtt", f"{h3['upload_id']}.mp4", f"{h3['upload_id']}.vtt"):
                        assert f"video-pipeline/labs/{lab}/{name}" in pipe.deleted
                    # ...and the pipeline may fill the lab again
                    up4 = (await client.post(f"{base}/upload", headers=tok)).json()
                    assert "upload_id" in up4

                    # A fresh recording on a lab with no video drops tracks left from an earlier one
                    db.add(LabVideoTrack(lab_id=lab, lang="hi", video_url=hi_url, upload_id=h3["upload_id"]))
                    await db.commit()
                    r = await client.post(f"{base}/attach", headers=tok, json={"upload_id": up4["upload_id"]})
                    assert r.status_code == 200, r.text
                    assert not list(await db.scalars(select(LabVideoTrack).where(LabVideoTrack.lab_id == lab).execution_options(populate_existing=True)))

                    # Never signed for learners: an S3 lab pointing at another blob (a lesson or studio video)
                    for other in (f"video-pipeline/{uuid.uuid4()}/{uuid.uuid4()}.mp4",
                                  f"course-studio/{uuid.uuid4()}/{uuid.uuid4()}/{uuid.uuid4()}.mp4",
                                  f"video-pipeline/labs/{manual}/{uuid.uuid4()}.mp4"):  # another lab's walkthrough
                        url = storage.blob_public_url(other)
                        await db.execute(update(Lab).where(Lab.id == shared).values(video_url=url, video_provider=LabVideoProvider.S3))
                        await db.commit()
                        sneaky = await db.scalar(
                            select(Lab).where(Lab.id == shared).options(selectinload(Lab.resources))
                            .execution_options(populate_existing=True)
                        )
                        pub = LabPublicRead.from_lab(sneaky)
                        assert pub.video_url == url and "sig=" not in pub.video_url
                        assert (pub.captions_url, pub.chapters_url, pub.video_tracks) == (None, None, [])
            finally:
                from sqlalchemy import delete

                from app.models.lab import CourseLabAttachment

                await db.rollback()
                await db.execute(delete(CourseLabAttachment).where(CourseLabAttachment.course_id.in_(course_ids)))
                await db.execute(delete(Lab).where(Lab.instructor_id == admin.id))
                await db.commit()
                await _finish(db, admin)

    run(scenario)


def test_lesson_form_save_keeps_own_blob_video(pipe):
    """The lesson edit form re-sends the URL with provider YOUTUBE and whole
    minutes: an unchanged pipeline (S3) video stays S3 with its exact duration."""

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson, VideoProvider
        from app.services import storage

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                _, ((lid, yt_id),) = await _course(
                    db, admin, CourseStatus.COMING_SOON,
                    lessons=[[("L1", LONG, None), ("YT", LONG, "https://www.youtube.com/watch?v=zzzzzzzzzzz")]],
                )
                url = storage.blob_public_url(f"video-pipeline/{lid}/{uuid.uuid4()}.mp4")
                lesson = await db.get(Lesson, lid)
                lesson.video_url, lesson.video_provider, lesson.duration_seconds = url, VideoProvider.S3, 412
                await db.commit()
                form = {"title": "L1 renamed", "type": "VIDEO", "video_url": url, "video_provider": "YOUTUBE", "duration_seconds": 420}
                async with _client() as client:
                    r = await client.patch(f"/api/content/lessons/{lid}", headers=auth, json=form)
                    assert r.status_code == 200, r.text
                    body = r.json()
                    assert (body["title"], body["video_url"], body["video_provider"], body["duration_seconds"]) == ("L1 renamed", url, "S3", 412)
                    # A real duration change is kept
                    r = await client.patch(f"/api/content/lessons/{lid}", headers=auth, json={**form, "duration_seconds": 600})
                    assert r.json()["video_provider"] == "S3" and r.json()["duration_seconds"] == 600
                    # A changed URL is the admin's choice, as before
                    new = "https://www.youtube.com/watch?v=yyyyyyyyyyy"
                    r = await client.patch(f"/api/content/lessons/{lid}", headers=auth, json={**form, "video_url": new})
                    assert (r.json()["video_url"], r.json()["video_provider"]) == (new, "YOUTUBE")
                    # YouTube lessons behave as before
                    r = await client.patch(
                        f"/api/content/lessons/{yt_id}", headers=auth,
                        json={**form, "video_url": "https://www.youtube.com/watch?v=zzzzzzzzzzz", "duration_seconds": 120},
                    )
                    assert r.json()["video_provider"] == "YOUTUBE" and r.json()["duration_seconds"] == 120
            finally:
                await _finish(db, admin)

    run(scenario)


def test_rerender_claim_replaces_own_old_video(pipe):
    """P10-41: claim_for_rerender lets the pipeline replace its own Blob video after the 3-day window; the live
    video stays until the new one is attached; other videos, and dry runs, change nothing."""

    async def scenario():
        from sqlalchemy import update

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson
        from app.models.course_studio import VideoPipelineLesson
        from app.services import storage
        from app.services import video_pipeline as vp

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                course, (ids,) = await _course(
                    db, admin, CourseStatus.PUBLISHED,
                    lessons=[[("Own video", LONG, None), ("YouTube one", LONG, "https://www.youtube.com/watch?v=aaaaaaaaaaa")]],
                )
                own, yt = ids
                async with _client() as client:
                    tok = await _token(client, auth)
                    r = await client.post(f"{BASE}/claim", headers=tok, json={"course_id": str(course.id)})
                    assert [ls["title"] for ls in r.json()["lessons"]] == ["Own video"]
                    up = (await client.post(f"{BASE}/lessons/{own}/upload", headers=tok)).json()["upload_id"]
                    r = await client.post(f"{BASE}/lessons/{own}/attach", headers=tok, json={"source": "blob", "upload_id": up})
                    assert r.status_code == 200, r.text
                    first_url = r.json()["video_url"]
                    first_blob = storage.pipeline_blob_names(own, uuid.UUID(up))[0]
                    await db.execute(
                        update(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == own)
                        .values(attached_at=datetime.now(UTC) - timedelta(days=10))
                    )
                    await db.commit()
                    assert (await client.post(f"{BASE}/lessons/{own}/upload", headers=tok)).status_code == 409

                    # Dry run: nothing changes.
                    res = dict(await vp.claim_for_rerender(db, [own, yt, uuid.uuid4()], apply=False))
                    assert res[own].startswith("would claim")
                    assert "pipeline's own attached Blob video" in res[yt]
                    assert (await client.post(f"{BASE}/lessons/{own}/upload", headers=tok)).status_code == 409

                    res = dict(await vp.claim_for_rerender(db, [own, yt], apply=True))
                    assert res[own] == "claimed for 7 days" and res[yt].startswith("skipped")
                    row = await db.get(VideoPipelineLesson, own)
                    await db.refresh(row)
                    # The row stays "blob" (attached), so release still refuses and the counts don't move.
                    assert row.status == "blob" and row.upload_id is None and row.rerender_until is not None
                    r = await client.post(f"{BASE}/lessons/{own}/release", headers=tok)
                    assert r.status_code == 409, r.text
                    # A lapsed re-render claim locks the video again.
                    await db.execute(
                        update(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == own)
                        .values(rerender_until=datetime.now(UTC) - timedelta(minutes=1))
                    )
                    await db.commit()
                    r = await client.post(f"{BASE}/lessons/{own}/upload", headers=tok)
                    assert r.status_code == 409 and "more than 3 days ago" in r.json()["detail"], r.text
                    res = dict(await vp.claim_for_rerender(db, [own], apply=True))
                    assert res[own] == "claimed for 7 days"
                    # The rerender's upload keeps the live video in place...
                    r = await client.post(f"{BASE}/lessons/{own}/upload", headers=tok)
                    assert r.status_code == 200, r.text
                    new_up = r.json()["upload_id"]
                    assert first_blob not in pipe.deleted
                    # While that upload is under way, another re-render claim is refused (it would orphan it).
                    res = dict(await vp.claim_for_rerender(db, [own], apply=True))
                    assert "under way" in res[own]
                    lesson = await db.get(Lesson, own)
                    await db.refresh(lesson)
                    assert lesson.video_url == first_url
                    # ...and the attach swaps it in and deletes the old files.
                    r = await client.post(f"{BASE}/lessons/{own}/attach", headers=tok, json={"source": "blob", "upload_id": new_up})
                    assert r.status_code == 200, r.text
                    await db.refresh(lesson)
                    assert lesson.video_url != first_url and new_up in lesson.video_url
                    assert first_blob in pipe.deleted
                    await db.refresh(row)
                    assert row.status == "blob" and row.rerender_until is None and not vp.rerender_claim(row, datetime.now(UTC))
                    # The YouTube lesson was never touched.
                    other = await db.get(Lesson, yt)
                    await db.refresh(other)
                    assert other.video_url == "https://www.youtube.com/watch?v=aaaaaaaaaaa"
            finally:
                await _finish(db, admin)

    run(scenario)


def test_youtube_move_claim_upload_attach_restore(pipe):
    """P8-27: claim_youtube_lessons lets the pipeline replace a lesson's YouTube video with a Blob upload; the YouTube
    video stays until the attach; restore_youtube_lessons puts it back and deletes the Blob files; other videos,
    other lessons and dry runs are not touched."""

    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson, VideoProvider
        from app.models.course_studio import VideoPipelineLesson
        from app.services import storage
        from app.services import video_pipeline as vp

        yt_url = "https://www.youtube.com/watch?v=bbbbbbbbbbb"
        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                course, (ids,) = await _course(
                    db, admin, CourseStatus.PUBLISHED,
                    lessons=[[("On YouTube", LONG, yt_url), ("No video", LONG, None), ("Other link", LONG, "https://cdn.example.com/a.mp4")]],
                )
                yt, empty, other = ids
                async with _client() as client:
                    tok = await _token(client, auth)
                    # Without a claim the YouTube lesson refuses an upload.
                    r = await client.post(f"{BASE}/lessons/{yt}/upload", headers=tok)
                    assert r.status_code == 409 and "already has a video" in r.json()["detail"], r.text

                    # Dry run: nothing changes.
                    res = dict(await vp.claim_youtube_lessons(db, [yt, empty, other, uuid.uuid4()], apply=False))
                    assert res[yt].startswith("would claim")
                    assert "isn't a YouTube link" in res[empty] and "isn't a YouTube link" in res[other]
                    assert await db.get(VideoPipelineLesson, yt) is None

                    res = dict(await vp.claim_youtube_lessons(db, [yt, empty], apply=True))
                    assert res[yt] == "claimed for 7 days" and res[empty].startswith("skipped")
                    row = await db.get(VideoPipelineLesson, yt)
                    await db.refresh(row)
                    assert row.status == "claimed" and row.youtube_id == "bbbbbbbbbbb"
                    # Claiming again refreshes the same claim.
                    assert dict(await vp.claim_youtube_lessons(db, [yt], apply=True))[yt] == "claimed for 7 days"

                    # The claim is for a Blob video: a YouTube attach can't swap in another video.
                    r = await client.post(f"{BASE}/lessons/{yt}/attach", headers=tok, json={"source": "youtube", "youtube_id": "ccccccccccc"})
                    assert r.status_code == 409, r.text
                    # Upload: the YouTube video stays on the lesson until the attach.
                    r = await client.post(f"{BASE}/lessons/{yt}/upload", headers=tok)
                    assert r.status_code == 200, r.text
                    up = r.json()["upload_id"]
                    lesson = await db.get(Lesson, yt)
                    await db.refresh(lesson)
                    assert lesson.video_url == yt_url
                    r = await client.post(f"{BASE}/lessons/{yt}/attach", headers=tok, json={"source": "blob", "upload_id": up, "duration_seconds": 181})
                    assert r.status_code == 200, r.text
                    await db.refresh(lesson)
                    assert lesson.video_provider == VideoProvider.S3 and up in lesson.video_url and lesson.duration_seconds == 181
                    await db.refresh(row)
                    assert row.status == "blob" and row.youtube_id == "bbbbbbbbbbb"
                    # The other lesson's video was never touched.
                    o = await db.get(Lesson, other)
                    await db.refresh(o)
                    assert o.video_url == "https://cdn.example.com/a.mp4"

                    # Restore: dry run first, then the YouTube video is back and the Blob files are deleted.
                    res = dict(await vp.restore_youtube_lessons(db, [yt, empty], apply=False))
                    assert res[yt].startswith("would put") and res[empty].startswith("skipped")
                    await db.refresh(lesson)
                    assert lesson.video_provider == VideoProvider.S3
                    res = dict(await vp.restore_youtube_lessons(db, [yt], apply=True))
                    assert res[yt] == "YouTube video back"
                    await db.refresh(lesson)
                    assert lesson.video_url == yt_url and lesson.video_provider == VideoProvider.YOUTUBE
                    assert storage.pipeline_blob_names(yt, uuid.UUID(up))[0] in pipe.deleted
                    await db.refresh(row)
                    assert row.status == "released"
                    # A released row can be claimed again for a second try.
                    assert dict(await vp.claim_youtube_lessons(db, [yt], apply=True))[yt] == "claimed for 7 days"
                    # If someone changes the video meanwhile, restore never overwrites it.
                    lesson.video_url = "https://www.youtube.com/watch?v=ddddddddddd"
                    await db.commit()
                    res = dict(await vp.restore_youtube_lessons(db, [yt], apply=True))
                    assert "changed since the move" in res[yt]
                    await db.refresh(lesson)
                    assert lesson.video_url.endswith("ddddddddddd")
            finally:
                await _finish(db, admin)

    run(scenario)


def test_youtube_lab_videos_clear_and_restore(pipe):
    """P8-40: clear_youtube_lab_videos takes a lab's YouTube video off (the lab and its duration stay, the YouTube
    id is kept on its pipeline row); other labs and dry runs are not touched; the pipeline can fill the cleared lab;
    restore_youtube_lab_videos puts the video back, but never over a newer video; clearing again changes nothing."""

    async def scenario():
        from sqlalchemy import delete

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus
        from app.models.lab import CourseLabAttachment, Lab, LabVideoProvider, LabVideoTrack, VideoPipelineLab
        from app.scripts._lab_args import _course_labs, saved_youtube_labs, youtube_labs
        from app.services import video_pipeline as vp

        yt_url = "https://youtu.be/eeeeeeeeeee"
        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            course_ids: list = []
            try:
                course, _ = await _course(db, admin, CourseStatus.PUBLISHED)
                course_ids.append(course.id)
                yt = await _lab(db, admin, [course.id], video=yt_url, provider=LabVideoProvider.YOUTUBE)
                loose = await _lab(db, admin, [], video="https://www.youtube.com/watch?v=fffffffffff", provider=None)
                other = await _lab(db, admin, [course.id], video="https://cdn.example.com/lab.mp4", provider=LabVideoProvider.S3)
                empty = await _lab(db, admin, [course.id])
                lab = await db.get(Lab, yt)
                lab.duration_seconds = 300
                db.add(LabVideoTrack(lab_id=yt, lang="hi", video_url="https://cdn.example.com/hi.mp4"))
                await db.commit()

                # Script selection: the course's labs; --all takes labs in no course too.
                assert sorted(map(str, (await _course_labs(db, [course.slug, "no-such-course"]))[0])) == sorted(map(str, [yt, other, empty]))
                assert {yt, loose} <= set(await youtube_labs(db)) and other not in await youtube_labs(db)

                # Dry run: nothing changes.
                res = dict(await vp.clear_youtube_lab_videos(db, [yt, loose, other, empty, uuid.uuid4()], apply=False))
                assert res[yt].startswith("would clear") and "hi video left as is" in res[yt]
                assert res[loose].startswith("would clear")
                assert "isn't a YouTube link" in res[other] and res[empty] == "skipped: no video"
                assert await db.get(VideoPipelineLab, yt) is None
                lab = await db.get(Lab, yt, populate_existing=True)
                assert lab.video_url == yt_url

                # Apply: video off, YouTube id kept, duration, guide and other-language track untouched.
                res = dict(await vp.clear_youtube_lab_videos(db, [yt, loose, other], apply=True))
                assert res[yt].startswith("cleared (YouTube id kept)") and res[loose].startswith("cleared")
                assert res[other].startswith("skipped")
                for lid, yid in ((yt, "eeeeeeeeeee"), (loose, "fffffffffff")):
                    lab = await db.get(Lab, lid, populate_existing=True)
                    assert (lab.video_url, lab.video_provider) == (None, None)
                    row = await db.get(VideoPipelineLab, lid, populate_existing=True)
                    assert row.youtube_id == yid
                lab = await db.get(Lab, yt, populate_existing=True)
                assert lab.duration_seconds == 300 and lab.description == "<p>Steps</p>"
                assert lab.video_languages == ["hi"]
                o = await db.get(Lab, other, populate_existing=True)
                assert o.video_url == "https://cdn.example.com/lab.mp4" and await db.get(VideoPipelineLab, other) is None
                assert {yt, loose} <= set(await saved_youtube_labs(db))

                # Clearing again is a no-op.
                res = dict(await vp.clear_youtube_lab_videos(db, [yt], apply=True))
                assert res[yt] == "skipped: no video"
                assert (await db.get(VideoPipelineLab, yt, populate_existing=True)).youtube_id == "eeeeeeeeeee"

                # The pipeline can fill the cleared lab (it has no video now).
                async with _client() as client:
                    tok = await _token(client, auth)
                    r = await client.post(f"{BASE}/labs/{yt}/upload", headers=tok)
                    assert r.status_code == 200, r.text
                await db.rollback()
                assert (await db.get(VideoPipelineLab, yt, populate_existing=True)).youtube_id == "eeeeeeeeeee"

                # Restore: dry run, then the video is back; the id stays on the row.
                res = dict(await vp.restore_youtube_lab_videos(db, [yt, other, empty], apply=False))
                assert res[yt].startswith("would put") and res[other] == res[empty] == "skipped: nothing to restore"
                assert (await db.get(Lab, yt, populate_existing=True)).video_url is None
                res = dict(await vp.restore_youtube_lab_videos(db, [yt], apply=True))
                assert res[yt] == "YouTube video back"
                lab = await db.get(Lab, yt, populate_existing=True)
                assert lab.video_url == "https://www.youtube.com/watch?v=eeeeeeeeeee"
                assert lab.video_provider == LabVideoProvider.YOUTUBE
                assert (await db.get(VideoPipelineLab, yt, populate_existing=True)).youtube_id == "eeeeeeeeeee"

                # A lab with a new video is never overwritten.
                lab = await db.get(Lab, loose, populate_existing=True)
                lab.video_url, lab.video_provider = "https://cdn.example.com/new.mp4", LabVideoProvider.S3
                await db.commit()
                res = dict(await vp.restore_youtube_lab_videos(db, [loose], apply=True))
                assert res[loose] == "skipped: it has a video now; restore by hand"
                assert (await db.get(Lab, loose, populate_existing=True)).video_url == "https://cdn.example.com/new.mp4"
            finally:
                await db.rollback()
                await db.execute(delete(CourseLabAttachment).where(CourseLabAttachment.course_id.in_(course_ids)))
                await db.execute(delete(Lab).where(Lab.instructor_id == admin.id))
                await db.commit()
                await _finish(db, admin)

    run(scenario)


def test_lab_rerender_claim_replaces_own_old_lab_video(pipe):
    """LV-15: claim_labs_for_rerender lets the pipeline replace a lab's own Blob video after the 3-day window; the
    live video stays until the new one is attached; someone else's video, and dry runs, change nothing."""

    async def scenario():
        from sqlalchemy import select, update

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus
        from app.models.lab import Lab, LabVideoProvider, LabVideoTrack, VideoPipelineLab
        from app.services import storage
        from app.services import video_pipeline as vp

        async with AsyncSessionLocal() as db:
            admin, auth = await _start(db)
            try:
                course, _ = await _course(db, admin, CourseStatus.PUBLISHED)
                lab = await _lab(db, admin, [course.id])
                manual = await _lab(
                    db, admin, [course.id], video="https://www.youtube.com/watch?v=zzzzzzzzzzz",
                    provider=LabVideoProvider.YOUTUBE,
                )
                async with _client() as client:
                    tok = await _token(client, auth)
                    base = f"{BASE}/labs/{lab}"
                    up = (await client.post(f"{base}/upload", headers=tok)).json()["upload_id"]
                    r = await client.post(f"{base}/attach", headers=tok, json={"upload_id": up})
                    assert r.status_code == 200, r.text
                    first_url = r.json()["video_url"]
                    first_blob = storage.pipeline_lab_blob_names(lab, uuid.UUID(up))[0]
                    await db.execute(
                        update(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab)
                        .values(attached_at=datetime.now(UTC) - timedelta(days=10))
                    )
                    await db.commit()
                    r = await client.post(f"{base}/upload", headers=tok)
                    assert r.status_code == 409 and "rerender_video_labs" in r.json()["detail"]

                    res = dict(await vp.claim_labs_for_rerender(db, [lab, manual, uuid.uuid4()], apply=False))
                    assert res[lab].startswith("would claim")
                    assert "pipeline's own attached Blob video" in res[manual]
                    assert any(v == "skipped: no such lab" for v in res.values())
                    assert (await client.post(f"{base}/upload", headers=tok)).status_code == 409

                    res = dict(await vp.claim_labs_for_rerender(db, [lab, manual], apply=True))
                    assert res[lab] == "claimed for 7 days" and res[manual].startswith("skipped")
                    row = await db.get(VideoPipelineLab, lab)
                    await db.refresh(row)
                    assert row.upload_id is None and vp.lab_rerender_claim(row, datetime.now(UTC))
                    # A lapsed claim locks it again.
                    await db.execute(
                        update(VideoPipelineLab).where(VideoPipelineLab.lab_id == lab)
                        .values(rerender_until=datetime.now(UTC) - timedelta(minutes=1))
                    )
                    await db.commit()
                    assert (await client.post(f"{base}/upload", headers=tok)).status_code == 409
                    assert dict(await vp.claim_labs_for_rerender(db, [lab], apply=True))[lab] == "claimed for 7 days"
                    # The new upload keeps the live video until it is attached.
                    r = await client.post(f"{base}/upload", headers=tok)
                    assert r.status_code == 200, r.text
                    new_up = r.json()["upload_id"]
                    assert first_blob not in pipe.deleted
                    assert "under way" in dict(await vp.claim_labs_for_rerender(db, [lab], apply=True))[lab]
                    row_lab = await db.get(Lab, lab)
                    await db.refresh(row_lab)
                    assert row_lab.video_url == first_url
                    # A Hindi track made for the old video goes with it (a re-recording; LV-15), and no new track
                    # may go live next to the old video while the replacement is open.
                    old_hi = uuid.uuid4()
                    old_hi_blob = f"video-pipeline/labs/{lab}/{old_hi}.mp4"
                    db.add(LabVideoTrack(lab_id=lab, lang="hi", video_url=storage.blob_public_url(old_hi_blob)))
                    await db.commit()
                    r = await client.post(f"{base}/tracks/hi/upload", headers=tok)
                    assert r.status_code == 409 and "being replaced" in r.text, r.text
                    r = await client.post(f"{base}/attach", headers=tok, json={"upload_id": new_up})
                    assert r.status_code == 200, r.text
                    await db.refresh(row_lab)
                    assert new_up in row_lab.video_url and first_blob in pipe.deleted
                    assert not list(await db.scalars(select(LabVideoTrack).where(LabVideoTrack.lab_id == lab).execution_options(populate_existing=True)))
                    assert old_hi_blob in pipe.deleted
                    # A track attached after the new English video stays.
                    h = (await client.post(f"{base}/tracks/hi/upload", headers=tok)).json()
                    r = await client.post(f"{base}/tracks/hi/attach", headers=tok, json={"upload_id": h["upload_id"]})
                    assert r.status_code == 200, r.text
                    assert len(list(await db.scalars(select(LabVideoTrack).where(LabVideoTrack.lab_id == lab).execution_options(populate_existing=True)))) == 1
                    await db.refresh(row)
                    assert row.rerender_until is None and not vp.lab_rerender_claim(row, datetime.now(UTC))
                    # An upload that was never attached and whose links expired doesn't block a claim for ever.
                    assert dict(await vp.claim_labs_for_rerender(db, [lab], apply=True))[lab] == "claimed for 7 days"
                    stale_up = (await client.post(f"{base}/upload", headers=tok)).json()["upload_id"]
                    await db.refresh(row)
                    row.updated_at = datetime.now(UTC) - timedelta(hours=3)
                    await db.commit()
                    assert dict(await vp.claim_labs_for_rerender(db, [lab], apply=True))[lab] == "claimed for 7 days"
                    assert any(stale_up in name for name in pipe.deleted)
                    await db.refresh(row_lab)
                    assert new_up in row_lab.video_url
                    other = await db.get(Lab, manual)
                    await db.refresh(other)
                    assert other.video_url == "https://www.youtube.com/watch?v=zzzzzzzzzzz"
            finally:
                await _finish(db, admin)

    run(scenario)
