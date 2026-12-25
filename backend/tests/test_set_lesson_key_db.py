"""Tests for app/scripts/set_lesson_key.py (OC5-05) against Postgres: dry run, apply, idempotent re-run, and the
refusals (bad key, missing lesson, key held by another lesson, lesson with a different key).

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_set_lesson_key_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import os
import uuid

import pytest

from tests.test_course_studio_db import _cleanup, _setup, run

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def test_set_lesson_key():
    async def scenario():
        from app.database import AsyncSessionLocal
        from app.models.course import Lesson, LessonType
        from app.scripts.set_lesson_key import set_lesson_key

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            try:
                free = Lesson(instructor_id=admin.id, title="Shared CI lesson", type=LessonType.TEXT, is_preview=False)
                keyed = Lesson(instructor_id=admin.id, title="Keyed", key=f"t{tag}.02", type=LessonType.TEXT, is_preview=False)
                db.add_all([free, keyed])
                await db.commit()
                free_id, keyed_id = free.id, keyed.id
                key = f"t{tag}.01"

                assert await set_lesson_key(db, free_id, key, apply=False) == "would set"
                await db.refresh(free)
                assert free.key is None
                assert await set_lesson_key(db, free_id, "bad key!", apply=True) == "refused: 'bad key!' is not a library key"
                assert await set_lesson_key(db, uuid.uuid4(), key, apply=True) == "refused: no such lesson"
                assert (await set_lesson_key(db, free_id, f"t{tag}.02", apply=True)).startswith(f"refused: lesson {keyed_id}")

                assert await set_lesson_key(db, free_id, key, apply=True) == "set"
                await db.refresh(free)
                assert free.key == key
                assert await set_lesson_key(db, free_id, key, apply=True) == "already set"
                assert await set_lesson_key(db, free_id, f"t{tag}.03", apply=True) == f"refused: the lesson already has key '{key}'"
            finally:
                await _cleanup(db, admin)

    run(scenario)
