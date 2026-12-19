"""Stable content keys on lessons and labs (P10-02): the outline importer and the Azure Foundation script match
by key first and title second (a title match is given the key), a key that belongs to another course is not
shared, and nothing that has a video (video_url, a pipeline upload or a video track) is ever deleted.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5439/lms_t2 \\
        .venv/bin/python -m pytest tests/test_content_keys_db.py
The pure checks at the top run without a database. Blob Storage is faked.
"""

import os
import uuid

import pytest

from app.scripts.import_course_outline import ImportRefused, check_bundle
from app.services.content_keys import clean_key, lab_key
from tests.test_course_studio_db import run
from tests.test_import_course_outline_db import (  # noqa: F401
    _bundle,
    _cleanup,
    _setup,
    _structure,
    blob,
)

needs_db = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def _keyed_bundle(slug: str, tag: str) -> dict:
    """The importer test bundle with keys unique to this test (keys are unique across the whole database)."""
    b = _bundle(slug)
    s1, s2 = b["sections"]
    s1["lessons"][0]["key"] = f"{slug}.01"
    s1["lessons"][1]["key"] = f"core-{tag}.01"
    s2["lessons"][0]["key"] = f"gh-{tag}.03"
    return b


# ---------------------------------------------------------------------------------------------
# pure
# ---------------------------------------------------------------------------------------------


def test_key_helpers():
    assert clean_key("  core-git.01 ") == "core-git.01"
    assert clean_key("") is None and clean_key(None) is None and clean_key("x" * 129) is None
    assert lab_key("azure-foundation", "setup") == "azure-foundation.lab-setup"
    assert lab_key("git-for-beginners", "01-1") == "git-for-beginners.lab-01-1"
    assert lab_key("x", "lib-labs.git-01") == "lib-labs.git-01"  # already a library key
    assert lab_key("x", None) is None


def test_bundle_check_rejects_duplicate_keys():
    b = _bundle("dup-keys")
    b["sections"][1]["lessons"][0]["key"] = b["sections"][0]["lessons"][0]["key"]
    b["sections"][1]["labs"] = [dict(b["sections"][0]["labs"][0], title="Lab: Another")]
    errs = check_bundle(b, "dup-keys")
    assert any("duplicate key" in e and "lesson" in e for e in errs)
    assert any("duplicate key" in e and "lab" in e for e in errs)


def test_real_outlines_pass_the_key_checks():
    from app.scripts.import_course_outline import DATA, load_bundle

    for path in sorted(DATA.glob("*.json")):
        load_bundle(path.stem)  # raises on a problem


# ---------------------------------------------------------------------------------------------
# the outline importer
# ---------------------------------------------------------------------------------------------


@needs_db
def test_import_sets_keys_and_matches_by_key(blob):  # noqa: F811
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Lesson, LessonType, SectionLesson
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            slug = f"key-{tag}"
            try:
                b = _keyed_bundle(slug, tag)
                await import_outline(slug, bundle=b, log=lambda *_: None)
                c = await _structure(db, slug)
                keys = {link.lesson.title: link.lesson.key for s in c.sections for link in s.lesson_links}
                assert keys == {"Welcome": f"{slug}.01", "What CI and CD really mean": f"core-{tag}.01",
                                "Triggers": f"gh-{tag}.03"}
                assert c.lab_attachments[0].lab.key == f"{slug}.lab-01-1"
                ids = {link.lesson.key: link.lesson_id for s in c.sections for link in s.lesson_links}
                lab_id = c.lab_attachments[0].lab_id

                # renamed in the bundle, and "Triggers" moved to the first section: same rows, same ids
                b["sections"][0]["lessons"][1]["title"] = "CI and CD, renamed"
                b["sections"][0]["labs"][0]["title"] = "Lab: Renamed"
                moved = b["sections"][1]["lessons"].pop(0)
                b["sections"][0]["lessons"].append(moved)
                b["sections"][1]["lessons"].append({"key": f"{slug}.09", "title": "Filler", "minutes": 3, "html": "<p>F.</p>"})
                logs: list[str] = []
                res = await import_outline(slug, bundle=b, log=logs.append)
                assert res["stats"]["lessons renamed (by key)"] == 1
                assert res["stats"]["lessons moved to another section (by key)"] == 1
                assert res["stats"]["labs renamed (by key)"] == 1
                assert not any("not in the bundle" in line for line in logs), logs
                c = await _structure(db, slug)
                s1 = c.sections[0]
                assert [(link.lesson.title, link.lesson_id) for link in s1.lesson_links] == [
                    ("Welcome", ids[f"{slug}.01"]), ("CI and CD, renamed", ids[f"core-{tag}.01"]), ("Triggers", ids[f"gh-{tag}.03"])]
                assert [link.lesson.title for link in c.sections[1].lesson_links] == ["Filler"]
                assert [(a.lab.title, a.lab_id) for a in c.lab_attachments] == [("Lab: Renamed", lab_id)]

                # a lesson made before keys existed (key NULL) is matched by title and given the key
                legacy = Lesson(instructor_id=admin.id, title="Legacy", type=LessonType.TEXT)
                db.add(legacy)
                await db.flush()
                db.add(SectionLesson(section_id=c.sections[1].id, lesson_id=legacy.id, order=5))
                legacy_id = legacy.id
                await db.commit()
                b["sections"][1]["lessons"].append({"key": f"{slug}.10", "title": "Legacy", "minutes": 3, "html": "<p>L.</p>"})
                res = await import_outline(slug, bundle=b, log=lambda *_: None)
                assert res["stats"]["lesson keys set"] == 1 and "lessons new" not in res["stats"]
                db.expire_all()
                assert (await db.get(Lesson, legacy_id)).key == f"{slug}.10"

                # the bundle changes a key (same title, old key gone from the bundle): same rows, new key, no copies
                from app.models.lab import Lab

                b["sections"][0]["lessons"][0]["key"] = f"{slug}.01b"
                b["sections"][0]["labs"][0]["key"] = "01-9"
                res = await import_outline(slug, bundle=b, log=lambda *_: None)
                assert res["stats"]["lesson keys changed"] == 1 and res["stats"]["lab keys changed"] == 1
                assert "lessons new" not in res["stats"] and "labs new" not in res["stats"]
                db.expire_all()
                assert (await db.get(Lesson, ids[f"{slug}.01"])).key == f"{slug}.01b"
                assert (await db.get(Lab, lab_id)).key == f"{slug}.lab-01-9"
            finally:
                await _cleanup(db, admin)

    run(go)


@needs_db
def test_a_key_held_by_another_course_is_not_shared(blob):  # noqa: F811
    async def go():
        from app.database import AsyncSessionLocal
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            first, second = f"key-{tag}-a", f"key-{tag}-b"
            try:
                await import_outline(first, bundle=_keyed_bundle(first, tag), log=lambda *_: None)
                logs: list[str] = []
                res = await import_outline(second, bundle=_keyed_bundle(second, tag), log=logs.append)
                # the library lessons (core-*, gh-*) already belong to the first course: the second gets its own copies
                assert res["stats"]["keys held by another course (not shared)"] == 2
                assert res["stats"]["lessons new"] == 3
                assert sum("belongs to a lesson of another course" in line for line in logs) == 2
                a = await _structure(db, first)
                a_ids = {link.lesson_id for s in a.sections for link in s.lesson_links}
                b = await _structure(db, second)
                b_lessons = [link.lesson for s in b.sections for link in s.lesson_links]
                assert not a_ids & {lesson.id for lesson in b_lessons}
                assert {lesson.title: lesson.key for lesson in b_lessons} == {
                    "Welcome": f"{second}.01", "What CI and CD really mean": None, "Triggers": None}
                # re-running is stable: the copies are found by title, no new lessons
                res = await import_outline(second, bundle=_keyed_bundle(second, tag), log=lambda *_: None)
                assert "lessons new" not in res["stats"]
            finally:
                await _cleanup(db, admin)

    run(go)


@needs_db
def test_replace_never_deletes_lessons_or_labs_with_video(blob):  # noqa: F811
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import Lesson, LessonType, SectionLesson
        from app.models.course_studio import VideoPipelineLesson
        from app.models.lab import CourseLabAttachment, Lab
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            slug = f"key-{tag}"
            try:
                await import_outline(slug, bundle=_keyed_bundle(slug, tag), log=lambda *_: None)
                c = await _structure(db, slug)
                s1 = c.sections[0]
                # three extra lessons the bundle doesn't have: one with a video, one with a bare pipeline claim (no
                # upload: not a video), one plain; and an extra lab with a video
                extra = {}
                for i, (title, url) in enumerate([("Has video", "https://x/v.mp4"), ("Claimed only", None), ("Plain", None)]):
                    lesson = Lesson(instructor_id=admin.id, title=title, type=LessonType.TEXT, video_url=url)
                    db.add(lesson)
                    await db.flush()
                    db.add(SectionLesson(section_id=s1.id, lesson_id=lesson.id, order=10 + i))
                    extra[title] = lesson.id
                db.add(VideoPipelineLesson(lesson_id=extra["Claimed only"], status="claimed"))
                lab = Lab(instructor_id=admin.id, title="Lab: walkthrough", video_url="https://x/lab.mp4")
                db.add(lab)
                await db.flush()
                db.add(CourseLabAttachment(course_id=c.id, lab_id=lab.id, section_id=s1.id, order=20))
                await db.commit()
                lab_id = lab.id

                # the importer refuses a lesson with pipeline rows (learner_refs); drop the claim for the real run
                logs: list[str] = []
                with pytest.raises(ImportRefused):
                    await import_outline(slug, bundle=_keyed_bundle(slug, tag), replace=True, log=logs.append)
                await db.rollback()
                await db.execute(VideoPipelineLesson.__table__.delete().where(VideoPipelineLesson.lesson_id == extra["Claimed only"]))
                await db.commit()

                logs = []
                res = await import_outline(slug, bundle=_keyed_bundle(slug, tag), replace=True, log=logs.append)
                assert res["stats"]["removed lessons"] == 2  # "Claimed only" and "Plain"
                assert res["stats"]["removed lessons with a video unlinked (kept)"] == 1
                assert res["stats"]["removed labs with a video unlinked (kept)"] == 1
                assert any("has a video" in line for line in logs)
                db.expire_all()
                kept = await db.get(Lesson, extra["Has video"])
                assert kept is not None and kept.video_url == "https://x/v.mp4"
                assert await db.scalar(select(SectionLesson.id).where(SectionLesson.lesson_id == kept.id)) is None  # unlinked
                assert await db.get(Lesson, extra["Plain"]) is None
                assert await db.get(Lab, lab_id) is not None
                c = await _structure(db, slug)
                assert [a.lab.title for a in c.lab_attachments] == ["Lab: First workflow"]
            finally:
                await _cleanup(db, admin)

    run(go)


@needs_db
def test_replace_keeps_a_keyed_lesson_whose_section_goes(blob):  # noqa: F811
    """--replace removes a section the bundle no longer has; a lesson in it whose key is still in the bundle is
    kept (with its id) and linked again where the bundle puts it."""
    async def go():
        from app.database import AsyncSessionLocal
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            slug = f"key-{tag}"
            try:
                b = _keyed_bundle(slug, tag)
                await import_outline(slug, bundle=b, log=lambda *_: None)
                c = await _structure(db, slug)
                triggers_id = c.sections[1].lesson_links[0].lesson_id
                b["sections"][0]["lessons"].append(b["sections"].pop(1)["lessons"][0])
                res = await import_outline(slug, bundle=b, replace=True, log=lambda *_: None)
                assert res["stats"]["removed sections"] == 1 and "removed lessons" not in res["stats"]
                assert res["stats"]["unlinked lessons linked again (by key)"] == 1
                c = await _structure(db, slug)
                assert [s.title for s in c.sections] == ["Start here"]
                assert c.sections[0].lesson_links[-1].lesson_id == triggers_id
            finally:
                await _cleanup(db, admin)

    run(go)


# ---------------------------------------------------------------------------------------------
# update_azure_foundation
# ---------------------------------------------------------------------------------------------


@needs_db
def test_azure_labs_match_by_key_and_labs_with_video_are_detached_not_deleted(monkeypatch):
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import (
            Course,
            CourseStatus,
            Lesson,
            LessonType,
            Section,
            SectionLesson,
        )
        from app.models.lab import (
            CourseLabAttachment,
            Lab,
            LabVideoTrack,
            VideoPipelineLab,
        )
        from app.scripts import update_azure_foundation as az
        from tests.test_update_azure_foundation_db import PAGE, _lab, _quiz

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"az-{uuid.uuid4().hex[:10]}"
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
                # labs from before keys: one plain, three with a video (url, Hindi track, pipeline upload)
                old = {}
                for title in ["Lab: Plain", "Lab: With url", "Lab: With track", "Lab: With upload", "Lab: Keep me"]:
                    lab = Lab(instructor_id=admin.id, title=title, video_url="https://x/l.mp4" if title == "Lab: With url" else None)
                    db.add(lab)
                    await db.flush()
                    db.add(CourseLabAttachment(course_id=c.id, lab_id=lab.id, section_id=s.id, order=5 + len(old)))
                    old[title] = lab.id
                db.add(LabVideoTrack(lab_id=old["Lab: With track"], lang="hi", video_url="https://x/hi.mp4"))
                db.add(VideoPipelineLab(lab_id=old["Lab: With upload"], upload_id=uuid.uuid4()))
                await db.commit()
                monkeypatch.setattr(az, "SLUG", slug)

                # only "Lab: Keep me" is still in labs.json: matched by title and given the key
                monkeypatch.setattr(az, "load", lambda: (PAGE, {"Networking": _quiz()}, {"Networking": [_lab("net-1", "Lab: Keep me", 1)]}))
                await az.main()
                db.expire_all()
                assert (await db.get(Lab, old["Lab: Keep me"])).key == f"{slug}.lab-net-1"
                assert await db.get(Lab, old["Lab: Plain"]) is None  # deleted, as before
                for title in ["Lab: With url", "Lab: With track", "Lab: With upload"]:
                    assert await db.get(Lab, old[title]) is not None, title  # kept
                    assert await db.scalar(select(CourseLabAttachment.id).where(CourseLabAttachment.lab_id == old[title])) is None
                c2 = await _structure(db, slug)
                assert [a.lab.title for a in c2.lab_attachments] == ["Lab: Keep me"]

                # renamed in labs.json, same key: the same lab, renamed
                monkeypatch.setattr(az, "load", lambda: (PAGE, {"Networking": _quiz()}, {"Networking": [_lab("net-1", "Lab: Renamed", 1)]}))
                await az.main()
                c3 = await _structure(db, slug)
                assert [(a.lab.title, a.lab_id) for a in c3.lab_attachments] == [("Lab: Renamed", old["Lab: Keep me"])]
            finally:
                await _cleanup(db, admin)  # video tracks and pipeline rows go with their labs (ON DELETE CASCADE)

    run(go)


@needs_db
def test_has_video_rule():
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Lesson, LessonType, LessonVideoTrack
        from app.models.course_studio import VideoPipelineLesson
        from app.services.content_keys import lessons_with_video

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            try:
                rows = {}
                for name in ["url", "video type", "track", "upload", "claim", "none"]:
                    lesson = Lesson(instructor_id=admin.id, title=name,
                                    type=LessonType.VIDEO if name == "video type" else LessonType.TEXT,
                                    video_url="https://x/v.mp4" if name == "url" else None)
                    db.add(lesson)
                    await db.flush()
                    rows[name] = lesson.id
                db.add(LessonVideoTrack(lesson_id=rows["track"], lang="hi", video_url="https://x/hi.mp4"))
                db.add(VideoPipelineLesson(lesson_id=rows["upload"], status="attached", upload_id=uuid.uuid4()))
                db.add(VideoPipelineLesson(lesson_id=rows["claim"], status="claimed"))
                await db.flush()
                found = await lessons_with_video(db, rows.values())
                assert {n for n, i in rows.items() if i in found} == {"url", "video type", "track", "upload"}
            finally:
                await _cleanup(db, admin)

    run(go)


@needs_db
def test_docker_script_refuses_when_learners_have_records(blob, monkeypatch):  # noqa: F811
    """P10-06: update_docker_for_beginners deletes and rebuilds the whole curriculum, so it refuses (changing
    nothing) when a learner has progress on a lesson it would delete."""

    async def go():
        from sqlalchemy import delete, func, select

        from app.database import AsyncSessionLocal
        from app.models.course import Course, SectionLesson
        from app.models.lesson_progress import LessonProgress
        from app.scripts import update_docker_for_beginners as dfb
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"dfb-{uuid.uuid4().hex[:8]}"
            monkeypatch.setattr(dfb, "COURSE_SLUG", slug)
            from app.models.user import User

            monkeypatch.setattr(dfb, "IMPORT_INSTRUCTOR_EMAIL", (await db.get(User, admin.id)).email)
            try:
                await import_outline(slug, bundle=_bundle(slug), log=lambda *_: None)
                c = await _structure(db, slug)
                lesson_id = c.sections[0].lesson_links[0].lesson_id
                db.add(LessonProgress(user_id=admin.id, lesson_id=lesson_id))
                await db.commit()
                before = await db.scalar(select(func.count()).select_from(SectionLesson)
                                         .where(SectionLesson.section_id.in_([s.id for s in c.sections])))
                description = c.description

                with pytest.raises(ImportRefused, match="1 lesson progress"):
                    await dfb.update_course(db)
                await db.rollback()
                db.expire_all()
                c = await _structure(db, slug)
                after = await db.scalar(select(func.count()).select_from(SectionLesson)
                                        .where(SectionLesson.section_id.in_([s.id for s in c.sections])))
                assert after == before and c.description == description
                assert (await db.scalar(select(Course.id).where(Course.slug == slug))) is not None
            finally:
                await db.rollback()
                await db.execute(delete(LessonProgress).where(LessonProgress.user_id == admin.id))
                await db.commit()
                await _cleanup(db, admin)

    run(go)
