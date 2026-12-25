"""app/services/topic_path.py (SEO-10): a course's topic path and where to start it."""

import os
import uuid
from decimal import Decimal

import pytest

from tests.test_course_studio_db import run
from tests.test_import_course_outline_db import _cleanup, _setup

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def test_leader_and_tie_breaks():
    async def go():
        from sqlalchemy import delete

        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus
        from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus
        from app.services.topic_path import topic_path_for_course

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            path_ids = []
            try:
                def course(name, status=CourseStatus.PUBLISHED):
                    c = Course(title=name, slug=f"tp-{name}-{tag}", status=status, instructor_id=admin.id,
                               price=Decimal("0"), highlights=[], includes=[], who_this_is_for=[],
                               prerequisites=[], learning_outcomes=[])
                    db.add(c)
                    return c

                draft, lead, a, b, soon, shared, lead2, other = (
                    course("draft", CourseStatus.DRAFT), course("lead"), course("a"), course("b"),
                    course("soon", CourseStatus.COMING_SOON), course("shared"), course("lead2"), course("other"))

                def path(name, courses, kind=LearningPathKind.TECHNOLOGY, status=LearningPathStatus.PUBLISHED):
                    p = LearningPath(title=name.title(), slug=f"tp-{name}-{tag}", kind=kind, status=status)
                    db.add(p)
                    p.items = [LearningPathCourse(course=c, order=i) for i, c in enumerate(courses)]
                    return p

                # The draft comes first but isn't live, so "lead" leads; "shared" is 4th here...
                big = path("big", [draft, lead, a, b, soon, shared])
                # ...and 2nd on the shorter path, which wins.
                small = path("small", [lead2, shared, other])
                career = path("career", [other, a], kind=LearningPathKind.CAREER_TRACK)
                hidden = path("hidden", [a], status=LearningPathStatus.DRAFT)
                await db.commit()
                path_ids = [big.id, small.id, career.id, hidden.id]

                r = await topic_path_for_course(db, lead.id)
                assert (r.path_slug, r.leader_slug, r.is_leader, r.course_count) == (big.slug, lead.slug, True, 4)
                r = await topic_path_for_course(db, b.id)
                assert (r.path_slug, r.leader_slug, r.is_leader) == (big.slug, lead.slug, False)
                r = await topic_path_for_course(db, shared.id)
                assert (r.path_slug, r.leader_slug) == (small.slug, lead2.slug)
                # Coming soon: still pointed at the leader.
                r = await topic_path_for_course(db, soon.id)
                assert (r.leader_slug, r.is_leader) == (lead.slug, False)
                # Only on career and draft paths besides "big": career/draft paths are ignored.
                r = await topic_path_for_course(db, a.id)
                assert r.path_slug == big.slug
                # A course on no topic path.
                lone = course("lone")
                await db.commit()
                assert await topic_path_for_course(db, lone.id) is None
            finally:
                await db.rollback()
                if path_ids:
                    await db.execute(delete(LearningPathCourse).where(LearningPathCourse.learning_path_id.in_(path_ids)))
                    await db.execute(delete(LearningPath).where(LearningPath.id.in_(path_ids)))
                    await db.commit()
                await _cleanup(db, admin)

    run(go)
