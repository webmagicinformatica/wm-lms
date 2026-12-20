"""app/scripts/set_course_price_and_publish.py (owner, 20 Dec): dry run by default, publishes Coming-soon courses
with one launch announcement, refuses draft/archived courses and bad items before changing anything."""

import os
import uuid
from decimal import Decimal

import pytest

from tests.test_course_studio_db import run
from tests.test_import_course_outline_db import _cleanup, _setup

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def test_parse_rejects_bad_items():
    from app.scripts.set_course_price_and_publish import parse

    assert parse("a 99 b 129.50 publish c 0".split()) == [
        ("a", Decimal("99"), False), ("b", Decimal("129.50"), True), ("c", Decimal("0"), False)]
    for bad in ("a", "a x", "a -1", "a 1.234", "publish 5", "a 1 a 2", "a nan", "a 99 go"):
        bad = bad.split()
        with pytest.raises(SystemExit):
            parse(bad)


def test_dry_run_apply_announce_once_and_refusals(monkeypatch):
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus
        from app.scripts import set_course_price_and_publish as script

        announced: list = []

        async def fake_announce(course_id):
            announced.append(course_id)
            async with AsyncSessionLocal() as s:  # mark it, as the real one does
                c = await s.get(Course, course_id)
                from datetime import datetime, timezone

                c.new_course_notified_at = datetime.now(timezone.utc)
                await s.commit()

        monkeypatch.setattr(script, "announce_new_course", fake_announce)
        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            tag = uuid.uuid4().hex[:8]
            slugs = {k: f"pp-{k}-{tag}" for k in ("soon", "live", "draft")}
            try:
                for k, st in (("soon", CourseStatus.COMING_SOON), ("live", CourseStatus.PUBLISHED), ("draft", CourseStatus.DRAFT)):
                    db.add(Course(title=k, slug=slugs[k], status=st, instructor_id=admin.id, price=Decimal("0"),
                                  highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[]))
                await db.commit()
                items = [(slugs["soon"], Decimal("99"), True), (slugs["live"], Decimal("129"), False)]

                async def state(k):
                    db.expire_all()
                    c = await db.scalar(__import__("sqlalchemy").select(Course).where(Course.slug == slugs[k]))
                    return c.status, c.price

                await script.run(items, apply=False)
                assert await state("soon") == (CourseStatus.COMING_SOON, Decimal("0")) and announced == []

                await script.run(items, apply=True)
                assert await state("soon") == (CourseStatus.PUBLISHED, Decimal("99"))
                assert await state("live") == (CourseStatus.PUBLISHED, Decimal("129"))
                assert len(announced) == 1

                await script.run(items, apply=True)  # re-run: nothing new, no second announcement
                assert len(announced) == 1

                with pytest.raises(SystemExit):  # a draft course stops the whole run
                    await script.run([(slugs["live"], Decimal("1"), False), (slugs["draft"], Decimal("5"), True)], apply=True)
                assert await state("live") == (CourseStatus.PUBLISHED, Decimal("129"))
                assert await state("draft") == (CourseStatus.DRAFT, Decimal("0"))
                with pytest.raises(SystemExit):
                    await script.run([("no-such-course-" + tag, Decimal("1"), False)], apply=True)
            finally:
                await _cleanup(db, admin)

    run(go)
