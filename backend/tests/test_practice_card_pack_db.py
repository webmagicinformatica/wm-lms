"""The course page's "Practice for <exam>" card picks the course's own exam (AUD-04).

A course can be a step in several certification tracks: the SAA-C03 course is also step 2 of the SAP-C03 track,
and the card offered the Professional pack. It now prefers the track where the course is the last step, and
otherwise the earliest step as before.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_practice_card_pack_db.py
"""

import os
import uuid
from decimal import Decimal

import pytest

from tests.test_course_progress_db import _client, run

needs_db = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


@needs_db
def test_practice_card_prefers_the_track_the_course_finishes():
    async def body():
        from app.database import AsyncSessionLocal
        from app.models.certification import Certification, CertificationCourse, CertificationStatus
        from app.models.course import Course, CourseStatus
        from app.models.mock_test import MockTestPack
        from app.models.user import Role, User

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin = User(name="Admin", email=f"pc-{tag}@example.com", role=Role.ADMIN)
            db.add(admin)
            await db.flush()

            def course(name):
                return Course(title=name, slug=f"{name}-{tag}", status=CourseStatus.PUBLISHED, instructor_id=admin.id,
                              price=Decimal("149"), highlights=[], includes=[], who_this_is_for=[], prerequisites=[],
                              learning_outcomes=[])

            foundation, associate, professional, other, shared = (
                course(n) for n in ("found", "assoc", "pro", "other", "shared"))
            db.add_all([foundation, associate, professional, other, shared])
            sap = Certification(title=f"SAP {tag}", slug=f"sap-{tag}", status=CertificationStatus.PUBLISHED, exam_domains=[])
            saa = Certification(title=f"SAA {tag}", slug=f"saa-{tag}", status=CertificationStatus.PUBLISHED, exam_domains=[])
            db.add_all([sap, saa])
            await db.flush()
            # The SAP track is listed first and puts the associate course at an earlier step than the SAA track.
            db.add_all([
                CertificationCourse(certification_id=sap.id, course_id=foundation.id, order=0),
                CertificationCourse(certification_id=sap.id, course_id=associate.id, order=1),
                CertificationCourse(certification_id=sap.id, course_id=professional.id, order=2),
                CertificationCourse(certification_id=saa.id, course_id=foundation.id, order=1),
                CertificationCourse(certification_id=saa.id, course_id=associate.id, order=2),
                # A tie: step 0 (never last) in both tracks. The shorter track (SAA, 3 steps) is the more specific.
                CertificationCourse(certification_id=sap.id, course_id=shared.id, order=0),
                CertificationCourse(certification_id=saa.id, course_id=shared.id, order=0),
            ])
            for cert, code in ((sap, "SAP"), (saa, "SAA")):
                db.add(MockTestPack(certification_id=cert.id, exam_code=f"{code}-{tag}", duration_minutes=30,
                                    is_published=True, domains=[{"name": "D1", "weight": 100}]))
            await db.commit()
            ids = {c: getattr(locals()[c], "id") for c in ("foundation", "associate", "professional", "other", "shared")}

        async with _client() as client:
            async def code(course_id):
                r = await client.get(f"/api/mock-tests/for-course/{course_id}")
                assert r.status_code == 200, r.text
                return r.json() and r.json()["exam_code"]

            assert await code(ids["associate"]) == f"SAA-{tag}"  # last step of SAA, not step 2 of SAP
            assert await code(ids["professional"]) == f"SAP-{tag}"
            assert await code(ids["foundation"]) == f"SAP-{tag}"  # never last: earliest step, as before
            assert await code(ids["other"]) is None
            for _ in range(3):  # a tie: the shorter track, every time
                assert await code(ids["shared"]) == f"SAA-{tag}"

    run(body)
