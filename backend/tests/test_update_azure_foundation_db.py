"""update_azure_foundation (P9-29): short labs sit right after the lesson they practise, the quiz goes last,
and labs no longer in labs.json are detached from the course (the Lab row is kept).

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_update_azure_foundation_db.py
"""

import os
import uuid

import pytest

from tests.test_course_studio_db import run
from tests.test_import_course_outline_db import _cleanup, _setup, _structure

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")

PAGE = {"description": "<p>About.</p>", "highlights": ["One"], "who_this_is_for": ["Devs"], "prerequisites": ["None"],
        "learning_outcomes": ["Azure"], "seo_title": "Azure", "seo_description": "Azure.", "tools": []}


def _quiz():
    return [{"prompt": f"Q{i}?", "options": ["a", "b", "c", "d"], "correct": 0, "explanation": "Because."} for i in range(10)]


def _lab(key, title, after=None):
    lab = {"key": key, "title": title, "minutes": 12, "html": f"<p>{title}</p>"}
    if after is not None:
        lab["after_lesson"] = after
    return lab


def test_short_labs_placed_after_their_lessons_and_old_labs_detached(monkeypatch):
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson
        from app.models.lab import Lab
        from app.scripts import update_azure_foundation as az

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
                for i, t in enumerate(["VNets", "Public vs private", "NSGs"]):
                    lesson = Lesson(instructor_id=admin.id, title=t, type=LessonType.TEXT)
                    db.add(lesson)
                    await db.flush()
                    db.add(SectionLesson(section_id=s.id, lesson_id=lesson.id, order=i))
                await db.commit()
                monkeypatch.setattr(az, "SLUG", slug)

                # first run: one long lab (no after_lesson), like the data before P9-29
                monkeypatch.setattr(az, "load", lambda: (PAGE, {"Networking": _quiz()}, {"Networking": [_lab("net", "Lab: Build the network")]}))
                await az.main()
                c1 = await _structure(db, slug)
                old_lab_id = c1.lab_attachments[0].lab_id

                # second run: short labs placed after lessons 1 and 3
                monkeypatch.setattr(az, "load", lambda: (PAGE, {"Networking": _quiz()}, {"Networking": [
                    _lab("net-1", "Lab: A VNet and two subnets", 1), _lab("net-2", "Lab: Lock it down with an NSG", 3)]}))
                await az.main()
                c2 = await _structure(db, slug)
                sec = c2.sections[0]
                items = [(link.order, link.lesson.title) for link in sec.lesson_links]
                items += [(a.order, a.lab.title) for a in c2.lab_attachments if a.section_id == sec.id]
                items += [(q.order, "quiz") for q in sec.quiz_links]
                assert [t for _, t in sorted(items)] == [
                    "VNets", "Lab: A VNet and two subnets", "Public vs private", "NSGs", "Lab: Lock it down with an NSG", "quiz"]
                assert len({o for o, _ in items}) == len(items)
                assert "Lab: Build the network" not in {a.lab.title for a in c2.lab_attachments}
                assert await db.scalar(select(Lab.id).where(Lab.id == old_lab_id)) == old_lab_id  # detached, not deleted
            finally:
                await _cleanup(db, admin)

    run(go)
