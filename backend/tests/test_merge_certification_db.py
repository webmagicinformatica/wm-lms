"""merge_certification folds a duplicate certification page into the one with the mock pack (AUD-06).

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_merge_certification_db.py
"""

import os
import uuid
from decimal import Decimal

import pytest

from tests.test_course_progress_db import run

needs_db = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


@needs_db
def test_merge_moves_steps_badge_and_fields_and_hides_the_old_page():
    async def body():
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload

        from app.database import AsyncSessionLocal
        from app.models.certification import Certification, CertificationCourse, CertificationStatus
        from app.models.course import Course, CourseStatus
        from app.models.mock_test import MockTestPack
        from app.models.taxonomy import Tag, Tool, ToolKind
        from app.models.track_enrollment import TrackEnrollment
        from app.models.user import Role, User
        from app.scripts.merge_certification import merge

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin = User(name="Admin", email=f"mc-{tag}@example.com", role=Role.ADMIN)
            both = User(name="Both", email=f"mc-both-{tag}@example.com", role=Role.STUDENT)
            db.add_all([admin, both])
            await db.flush()

            def course(name):
                return Course(title=name, slug=f"{name}-{tag}", status=CourseStatus.PUBLISHED, instructor_id=admin.id,
                              price=Decimal("149"), highlights=[], includes=[], who_this_is_for=[], prerequisites=[],
                              learning_outcomes=[])

            found, other, prep, extra = (course(n) for n in ("found", "other", "prep", "extra"))
            badge = Tool(name=f"Cert {tag}", slug=f"cert-{tag}", kind=ToolKind.CERT)
            label = Tag(name=f"Label {tag}", slug=f"label-{tag}")
            db.add_all([found, other, prep, extra, badge, label])
            old = Certification(title=f"Old {tag}", slug=f"old-{tag}", status=CertificationStatus.PUBLISHED,
                                exam_domains=[], thumbnail_url="https://example.com/t.png", tools=[badge],
                                tags=[label])
            main = Certification(title=f"Main {tag}", slug=f"main-{tag}", status=CertificationStatus.PUBLISHED,
                                 exam_domains=[], description="Main page.", official_url="https://example.com/exam")
            db.add_all([old, main])
            await db.flush()
            db.add_all([
                CertificationCourse(certification_id=old.id, course_id=found.id, order=0, stage="Foundations"),
                CertificationCourse(certification_id=old.id, course_id=other.id, order=1),
                CertificationCourse(certification_id=old.id, course_id=prep.id, order=2, stage="Exam prep"),
                CertificationCourse(certification_id=main.id, course_id=prep.id, order=0),
                CertificationCourse(certification_id=main.id, course_id=extra.id, order=1),
            ])
            db.add_all([  # admin follows only the old track; "both" follows both
                TrackEnrollment(user_id=admin.id, kind="certification", track_id=old.id),
                TrackEnrollment(user_id=both.id, kind="certification", track_id=old.id),
                TrackEnrollment(user_id=both.id, kind="certification", track_id=main.id),
            ])
            db.add(MockTestPack(certification_id=main.id, exam_code=f"M-{tag}", duration_minutes=30, is_published=True,
                                domains=[{"name": "D1", "weight": 100}]))
            await db.commit()
            ids = (old.id, main.id)
            draft = Certification(title=f"Draft {tag}", slug=f"draft-{tag}", status=CertificationStatus.DRAFT,
                                  exam_domains=[])
            db.add(draft)
            await db.commit()

        async with AsyncSessionLocal() as db:
            with pytest.raises(ValueError, match="mock-test pack"):
                await merge(db, f"main-{tag}", f"old-{tag}")  # the pack's page must survive
            await db.rollback()
        async with AsyncSessionLocal() as db:
            with pytest.raises(ValueError, match="not published"):
                await merge(db, f"old-{tag}", f"draft-{tag}")  # a wrong main slug must not hide both pages
            await db.rollback()

        async with AsyncSessionLocal() as db:
            log = await merge(db, f"old-{tag}", f"main-{tag}")
            await db.commit()
            assert any(line.startswith("ADD badge") for line in log), log

        async with AsyncSessionLocal() as db:
            load = (selectinload(Certification.items).selectinload(CertificationCourse.course),
                    selectinload(Certification.tools), selectinload(Certification.tags))
            old = await db.scalar(select(Certification).where(Certification.id == ids[0]).options(*load))
            main = await db.scalar(select(Certification).where(Certification.id == ids[1]).options(*load))
            steps = [(i.course.slug.split("-")[0], i.order, i.stage) for i in sorted(main.items, key=lambda i: i.order)]
            # The main-only step goes before the first shared step, so the exam-prep step stays last.
            assert steps == [("found", 0, "Foundations"), ("other", 1, None), ("extra", 2, None), ("prep", 3, "Exam prep")]
            assert old.items == [] and old.status == CertificationStatus.DRAFT
            assert [t.slug for t in main.tools] == [f"cert-{tag}"]
            assert [t.slug for t in main.tags] == [f"label-{tag}"]
            followers = (await db.execute(select(TrackEnrollment.track_id).where(
                TrackEnrollment.kind == "certification", TrackEnrollment.track_id.in_(ids)))).scalars().all()
            assert sorted(map(str, followers)) == [str(ids[1])] * 2  # both learners on main, none left on old
            assert main.thumbnail_url == "https://example.com/t.png"  # filled
            assert main.description == "Main page." and main.official_url == "https://example.com/exam"  # kept

    run(body)


@needs_db
def test_skip_cert_leaves_the_retired_badge_behind():
    async def body():
        from app.database import AsyncSessionLocal
        from app.models.certification import Certification, CertificationStatus
        from app.models.taxonomy import Tool, ToolKind
        from app.scripts.merge_certification import merge

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            badge = Tool(name=f"Retired {tag}", slug=f"retired-{tag}", kind=ToolKind.CERT)
            old = Certification(title=f"Old {tag}", slug=f"old-{tag}", status=CertificationStatus.PUBLISHED, exam_domains=[],
                                tools=[badge])
            main = Certification(title=f"Main {tag}", slug=f"main-{tag}", status=CertificationStatus.PUBLISHED, exam_domains=[])
            db.add_all([badge, old, main])
            await db.commit()

        async with AsyncSessionLocal() as db:
            log = await merge(db, f"old-{tag}", f"main-{tag}", skip_cert=True)
            assert f"SKIP badge Retired {tag}" in log, log
            await db.commit()

        async with AsyncSessionLocal() as db:
            from sqlalchemy import select
            from sqlalchemy.orm import selectinload

            main = await db.scalar(select(Certification).where(Certification.slug == f"main-{tag}")
                                   .options(selectinload(Certification.tools)))
            assert main.tools == []

    run(body)
