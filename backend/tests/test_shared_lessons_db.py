"""One lesson, many courses (P10-12): a lesson key held by another course's lesson is shared (the same row is
linked), and a keyless copy a course got before sharing existed is merged into it: the copy with the video is
kept, learner records block a merge, a Published course loses no rows, and a dry run changes nothing.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5439/lms_t5 \\
        .venv/bin/python -m pytest tests/test_shared_lessons_db.py
Skipped when TEST_DATABASE_URL isn't set. Blob Storage is faked.
"""

import os
import uuid

import pytest

from tests.test_content_keys_db import _keyed_bundle
from tests.test_course_studio_db import run
from tests.test_import_course_outline_db import (  # noqa: F401
    _cleanup,
    _setup,
    _structure,
    blob,
)

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

CORE = "What CI and CD really mean"
TRIGGERS = "Triggers"


def _quiet(*_):
    return None


def _keyless(slug: str, tag: str) -> dict:
    """The second course's bundle as it was before sharing: its library lessons had no key (keyless copies)."""
    b = _keyed_bundle(slug, tag)
    b["sections"][0]["lessons"][1]["key"] = None
    b["sections"][1]["lessons"][0]["key"] = None
    return b


def _ids(course) -> dict:
    return {link.lesson.title: link.lesson_id for s in course.sections for link in s.lesson_links}


async def _ids_of(db, slug) -> dict:
    """title -> lesson id of a course's lessons (read at once: the next _structure call expires everything)."""
    return _ids(await _structure(db, slug))


async def _two_courses(db, tag):
    """Course A holds the library keys; course B has keyless copies of the two library lessons."""
    from app.scripts.import_course_outline import import_outline

    a, b = f"shr-{tag}-a", f"shr-{tag}-b"
    await import_outline(a, bundle=_keyed_bundle(a, tag), log=_quiet)
    await import_outline(b, bundle=_keyless(b, tag), log=_quiet)
    held, copies = await _ids_of(db, a), await _ids_of(db, b)
    assert held[CORE] != copies[CORE] and held[TRIGGERS] != copies[TRIGGERS]
    return a, b, held, copies


async def _set_status(db, slug, status):
    from sqlalchemy import update

    from app.models.course import Course

    await db.execute(update(Course).where(Course.slug == slug).values(status=status))
    await db.commit()


def test_a_new_import_shares_the_keyed_lessons(blob):  # noqa: F811
    async def go():
        from app.database import AsyncSessionLocal
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            a, b = f"shr-{tag}-a", f"shr-{tag}-b"
            try:
                await import_outline(a, bundle=_keyed_bundle(a, tag), log=_quiet)
                bundle = _keyed_bundle(b, tag)
                bundle["sections"][0]["lessons"][1]["html"] = "<p>Fixed once, for every course.</p>"
                res = await import_outline(b, bundle=bundle, log=_quiet)
                assert res["stats"]["lessons shared with another course (by key)"] == 2
                assert res["stats"]["lessons new"] == 1  # only b's own Welcome
                ia, ib = await _ids_of(db, a), await _ids_of(db, b)
                assert ia[CORE] == ib[CORE] and ia[TRIGGERS] == ib[TRIGGERS]
                assert ia["Welcome"] != ib["Welcome"]
                assert res["mapping"][f"core-{tag}.01"] == str(ia[CORE])
                # one row: the fix from b's bundle shows in a too
                ca = await _structure(db, a)
                assert ca.sections[0].lesson_links[1].lesson.body_content == "<p>Fixed once, for every course.</p>"
                # re-runs are stable in both courses
                res = await import_outline(b, bundle=bundle, log=_quiet)
                assert "lessons new" not in res["stats"] and "lessons shared with another course (by key)" not in res["stats"]
                res = await import_outline(a, bundle=_keyed_bundle(a, tag), log=_quiet)
                assert "lessons new" not in res["stats"]
                assert await _ids_of(db, b) == ib
            finally:
                await _cleanup(db, admin)

    run(go)


def test_a_keyless_copy_is_merged_into_the_shared_lesson(blob):  # noqa: F811
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Lesson
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            try:
                a, b, held, copies = await _two_courses(db, tag)
                logs: list[str] = []
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=logs.append)
                assert res["stats"]["lesson copies merged (relinked to the shared lesson)"] == 2
                assert res["stats"]["merged rows removed"] == 2
                assert "lessons new" not in res["stats"]
                cb = await _structure(db, b)
                assert _ids(cb)[CORE] == held[CORE] and _ids(cb)[TRIGGERS] == held[TRIGGERS]
                assert [link.lesson.title for link in cb.sections[0].lesson_links] == ["Welcome", CORE]  # same place
                db.expire_all()
                assert await db.get(Lesson, copies[CORE]) is None and await db.get(Lesson, copies[TRIGGERS]) is None
                assert _ids(await _structure(db, a)) == held
                # nothing left to merge on the next run
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=_quiet)
                assert not any(k.startswith("lesson copies") for k in res["stats"])
            finally:
                await _cleanup(db, admin)

    run(go)


def test_the_copy_with_the_video_is_kept_and_takes_the_key(blob):  # noqa: F811
    async def go():
        from sqlalchemy import select, update

        from app.database import AsyncSessionLocal
        from app.models.course import (
            Lesson,
            LessonResource,
            LessonResourceType,
            LessonType,
        )
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            try:
                a, b, held, copies = await _two_courses(db, tag)
                # b's copy of the core lesson has the video (and the shared row a resource, which moves with it);
                # both Triggers rows have one
                await db.execute(update(Lesson).where(Lesson.id == copies[CORE])
                                 .values(video_url="https://x/core.mp4", type=LessonType.VIDEO))
                await db.execute(update(Lesson).where(Lesson.id.in_([copies[TRIGGERS], held[TRIGGERS]]))
                                 .values(video_url="https://x/t.mp4", type=LessonType.VIDEO))
                db.add(LessonResource(lesson_id=held[CORE], title="Cheat sheet", type=LessonResourceType.FILE, url="https://x/sheet.pdf"))
                await db.commit()
                logs: list[str] = []
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=logs.append)
                assert res["stats"]["lesson copies merged (the copy has the video and takes the key)"] == 1
                assert res["stats"]["lesson copies not merged (both have a video)"] == 1
                assert res["stats"]["merged rows removed"] == 1
                assert any("both have a video" in line for line in logs)
                db.expire_all()
                kept = await db.get(Lesson, copies[CORE])
                assert kept.key == f"core-{tag}.01" and kept.video_url == "https://x/core.mp4"
                assert await db.get(Lesson, held[CORE]) is None
                ia, ib = await _ids_of(db, a), await _ids_of(db, b)
                assert ia[CORE] == copies[CORE] == ib[CORE]  # a now links the copy with the video
                moved = await db.scalars(select(LessonResource.title).where(LessonResource.lesson_id == copies[CORE]))
                assert list(moved) == ["Cheat sheet"]
                # both Triggers rows stay where they were
                assert ia[TRIGGERS] == held[TRIGGERS] and ib[TRIGGERS] == copies[TRIGGERS]
                assert (await db.get(Lesson, copies[TRIGGERS])).key is None
            finally:
                from sqlalchemy import delete

                await db.rollback()
                await db.execute(delete(LessonResource).where(LessonResource.title == "Cheat sheet",
                                                              LessonResource.url == "https://x/sheet.pdf"))
                await db.commit()
                await _cleanup(db, admin)

    run(go)


def test_learner_records_block_a_merge(blob):  # noqa: F811
    async def go():
        from sqlalchemy import delete

        from app.database import AsyncSessionLocal
        from app.models.course import Lesson
        from app.models.lesson_bookmark import LessonBookmark
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            try:
                _a, b, held, copies = await _two_courses(db, tag)
                db.add(LessonBookmark(user_id=admin.id, lesson_id=copies[CORE]))
                await db.commit()
                logs: list[str] = []
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=logs.append)
                assert res["stats"]["lesson copies not merged (learner records)"] == 1
                assert res["stats"]["lesson copies merged (relinked to the shared lesson)"] == 1  # Triggers
                assert any("1 lesson bookmarks" in line for line in logs)
                cb = await _structure(db, b)
                assert _ids(cb)[CORE] == copies[CORE] and _ids(cb)[TRIGGERS] == held[TRIGGERS]
                db.expire_all()
                assert (await db.get(Lesson, copies[CORE])).key is None
            finally:
                await db.rollback()
                await db.execute(delete(LessonBookmark).where(LessonBookmark.user_id == admin.id))
                await db.commit()
                await _cleanup(db, admin)

    run(go)


def test_a_published_course_loses_no_rows(blob):  # noqa: F811
    """Owner 19 Dec, "safe auto-update": through the content library a Published course is only added to and
    edited. Its keyless copy is relinked only when it has no video and no learner records, and is kept (unlinked)."""
    async def go():
        from sqlalchemy import select, update

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson, LessonType, SectionLesson
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            try:
                a, b, held, copies = await _two_courses(db, tag)
                await _set_status(db, b, CourseStatus.PUBLISHED)
                await db.execute(update(Lesson).where(Lesson.id == copies[TRIGGERS])
                                 .values(video_url="https://x/t.mp4", type=LessonType.VIDEO))
                await db.commit()
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=_quiet, library_only=True)
                assert res["stats"]["lesson copies merged (relinked to the shared lesson)"] == 1
                assert res["stats"]["merged rows kept unlinked (published course)"] == 1
                assert res["stats"]["lesson copies left as they are (published course)"] == 1
                assert "merged rows removed" not in res["stats"]
                cb = await _structure(db, b)
                assert _ids(cb)[CORE] == held[CORE] and _ids(cb)[TRIGGERS] == copies[TRIGGERS]
                db.expire_all()
                assert await db.get(Lesson, copies[CORE]) is not None  # kept, only unlinked
                assert await db.scalar(select(SectionLesson.id).where(SectionLesson.lesson_id == copies[CORE])) is None

                # the other way round: a Coming-soon course's copy has the video, the keyed row sits in a Published
                # course: the Published course is relinked to the copy, and its old row is kept, unlinked
                await _set_status(db, b, CourseStatus.COMING_SOON)
                await _set_status(db, a, CourseStatus.PUBLISHED)
                await db.execute(update(Lesson).where(Lesson.id == held[TRIGGERS]).values(video_url=None, type=LessonType.TEXT))
                await db.commit()
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=_quiet, library_only=True)
                assert res["stats"]["lesson copies merged (the copy has the video and takes the key)"] == 1
                assert res["stats"]["merged rows kept unlinked (published course)"] == 1
                db.expire_all()
                assert _ids(await _structure(db, a))[TRIGGERS] == copies[TRIGGERS]
                old = await db.get(Lesson, held[TRIGGERS])
                assert old is not None and old.key is None
                assert (await db.get(Lesson, copies[TRIGGERS])).key == f"gh-{tag}.03"
            finally:
                await _cleanup(db, admin)

    run(go)


def test_a_dry_run_reports_the_merges_and_changes_nothing(blob):  # noqa: F811
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Lesson
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            try:
                _a, b, held, copies = await _two_courses(db, tag)
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=_quiet, dry_run=True)
                assert res["stats"]["lesson copies merged (relinked to the shared lesson)"] == 2
                assert res["stats"]["merged rows removed"] == 2
                db.expire_all()
                assert _ids(await _structure(db, b)) == copies
                assert (await db.get(Lesson, copies[CORE])).key is None
                assert (await db.get(Lesson, held[CORE])).key == f"core-{tag}.01"
            finally:
                await _cleanup(db, admin)

    run(go)


def test_copies_other_courses_use_or_with_another_preview_flag_are_left(blob):  # noqa: F811
    async def go():
        from sqlalchemy import update

        from app.database import AsyncSessionLocal
        from app.models.course import (
            Course,
            CourseStatus,
            Lesson,
            Section,
            SectionLesson,
        )
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            try:
                _a, b, _held, copies = await _two_courses(db, tag)
                # a third course links b's copy of the core lesson; b's Triggers copy is its free preview
                other = Course(title="Other", slug=f"shr-{tag}-c", status=CourseStatus.COMING_SOON, instructor_id=admin.id,
                               highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
                db.add(other)
                await db.flush()
                s = Section(course_id=other.id, title="Borrowed", order=0)
                db.add(s)
                await db.flush()
                db.add(SectionLesson(section_id=s.id, lesson_id=copies[CORE], order=0))
                await db.execute(update(Lesson).where(Lesson.id == copies[TRIGGERS]).values(is_preview=True))
                await db.commit()
                res = await import_outline(b, bundle=_keyed_bundle(b, tag), log=_quiet)
                assert res["stats"]["lesson copies not merged (also used by another course)"] == 1
                assert res["stats"]["lesson copies not merged (free preview differs)"] == 1
                assert not any(k.startswith("merged rows") for k in res["stats"])
                assert await _ids_of(db, b) == copies
            finally:
                await _cleanup(db, admin)

    run(go)


def test_a_shared_keyed_lesson_whose_key_changes_keeps_a_key(blob):  # noqa: F811
    """The bundle renames a shared lesson's key: it is still the library lesson (new key, still editable)."""
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Lesson
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            a, b = f"shr-{tag}-a", f"shr-{tag}-b"
            try:
                await import_outline(a, bundle=_keyed_bundle(a, tag), log=_quiet)
                await import_outline(b, bundle=_keyed_bundle(b, tag), log=_quiet)
                core_id = (await _ids_of(db, a))[CORE]
                bundle = _keyed_bundle(a, tag)
                bundle["sections"][0]["lessons"][1]["key"] = f"core-{tag}.01b"
                bundle["sections"][0]["lessons"][1]["html"] = "<p>Renamed key.</p>"
                res = await import_outline(a, bundle=bundle, log=_quiet)
                assert res["stats"]["lesson keys changed"] == 1 and "shared lessons left without a key" not in res["stats"]
                db.expire_all()
                lesson = await db.get(Lesson, core_id)
                assert (lesson.key, lesson.body_content) == (f"core-{tag}.01b", "<p>Renamed key.</p>")
                assert (await _ids_of(db, b))[CORE] == core_id
            finally:
                await _cleanup(db, admin)

    run(go)
