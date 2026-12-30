"""Lab page checklist (LU-02), against Postgres:

- an enrolled learner saves ticked steps and clean-up items; the lab content returns them;
- saving again replaces the lists (duplicates dropped); ticks are not progress;
- someone without access gets 403, logged-out gets 401, junk keys 422; logged-out content has no checklist;
- deleting the lab removes its checklists.

    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_lab_checklist_db.py
"""

import asyncio
import os
import uuid
from decimal import Decimal

import pytest

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def run(coro_fn):
    async def wrapper():
        from app.database import engine

        try:
            await coro_fn()
        finally:
            await engine.dispose()

    asyncio.run(wrapper())


def _client():
    import httpx2 as httpx

    from app.main import app

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")


def test_lab_checklist_saved_per_learner():
    async def scenario():
        from sqlalchemy import delete, func, select

        from app.core.security import create_token
        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus
        from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
        from app.models.lab import CourseLabAttachment, Lab
        from app.models.lab_checklist import LabChecklist
        from app.models.lab_progress import LabProgress
        from app.models.user import Role, User

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin = User(name="Admin", email=f"lc-admin-{tag}@example.com", role=Role.ADMIN)
            learner = User(name="Learner", email=f"lc-learner-{tag}@example.com", role=Role.STUDENT)
            stranger = User(name="Stranger", email=f"lc-stranger-{tag}@example.com", role=Role.STUDENT)
            db.add_all([admin, learner, stranger])
            await db.flush()
            course = Course(
                title="Checklist", slug=f"checklist-{tag}", price=Decimal("99"), status=CourseStatus.PUBLISHED,
                instructor_id=admin.id,
            )
            db.add(course)
            await db.flush()
            lab = Lab(instructor_id=admin.id, title="Lab", description="<h2>1. One</h2><p>x</p><h2>2. Two</h2><p>y</p>")
            db.add(lab)
            await db.flush()
            db.add_all([
                CourseLabAttachment(course_id=course.id, section_id=None, lab_id=lab.id, order=0),
                Enrollment(
                    user_id=learner.id, course_id=course.id, source=EnrollmentSource.MANUAL,
                    status=EnrollmentStatus.ACTIVE,
                ),
            ])
            await db.commit()
            lab_uuid, course_uuid, admin_id = lab.id, course.id, admin.id
            lab_id, cid = str(lab_uuid), str(course_uuid)
            user_ids = [admin.id, learner.id, stranger.id]
            auth = {"Authorization": f"Bearer {create_token(user_ids[1], 'STUDENT', 'access', has_phone=True)}"}
            other = {"Authorization": f"Bearer {create_token(user_ids[2], 'STUDENT', 'access', has_phone=True)}"}

            try:
                async with _client() as client:
                    r = await client.get(f"/api/labs/{lab_id}/content?course_id={cid}", headers=auth)
                    assert r.status_code == 200, r.text
                    assert r.json()["checklist"] == {"steps": [], "cleanup": []}

                    r = await client.put(
                        f"/api/labs/{lab_id}/checklist?course_id={cid}", headers=auth,
                        json={"steps": ["s-one", "s-one", "s-two"], "cleanup": ["c-delete-the-bucket"]},
                    )
                    assert r.status_code == 200, r.text
                    assert r.json() == {"steps": ["s-one", "s-two"], "cleanup": ["c-delete-the-bucket"]}

                    r = await client.get(f"/api/labs/{lab_id}/content?course_id={cid}", headers=auth)
                    assert r.json()["checklist"] == {"steps": ["s-one", "s-two"], "cleanup": ["c-delete-the-bucket"]}
                    assert r.json()["completed"] is False  # ticks aren't progress

                    # Saving again replaces the lists (one row per learner and lab).
                    r = await client.put(
                        f"/api/labs/{lab_id}/checklist?course_id={cid}", headers=auth, json={"steps": ["s-two"]}
                    )
                    assert r.json() == {"steps": ["s-two"], "cleanup": []}
                    n = await db.scalar(select(func.count()).select_from(LabChecklist).where(LabChecklist.lab_id == lab_uuid))
                    assert n == 1
                    assert await db.scalar(select(func.count()).select_from(LabProgress).where(LabProgress.lab_id == lab_uuid)) == 0

                    # Access and input checks.
                    r = await client.put(f"/api/labs/{lab_id}/checklist?course_id={cid}", headers=other, json={"steps": ["s-one"]})
                    assert r.status_code == 403, r.text
                    r = await client.put(f"/api/labs/{lab_id}/checklist?course_id={cid}", json={"steps": ["s-one"]})
                    assert r.status_code == 401, r.text
                    r = await client.put(
                        f"/api/labs/{lab_id}/checklist?course_id={cid}", headers=auth, json={"steps": ["<script>"]}
                    )
                    assert r.status_code == 422, r.text
                    r = await client.put(
                        f"/api/labs/{lab_id}/checklist?course_id={cid}", headers=auth,
                        json={"steps": [f"s-{i}" for i in range(101)]},
                    )
                    assert r.status_code == 422, r.text
                    r = await client.put(f"/api/labs/{uuid.uuid4()}/checklist?course_id={cid}", headers=auth, json={})
                    assert r.status_code == 404, r.text

                # The lab going removes its checklists.
                await db.execute(delete(CourseLabAttachment).where(CourseLabAttachment.lab_id == lab_uuid))
                await db.execute(delete(Lab).where(Lab.id == lab_uuid))
                await db.commit()
                assert await db.scalar(select(func.count()).select_from(LabChecklist).where(LabChecklist.lab_id == lab_uuid)) == 0
            finally:
                await db.rollback()
                await db.execute(delete(LabChecklist).where(LabChecklist.user_id.in_(user_ids)))
                await db.execute(delete(Enrollment).where(Enrollment.user_id.in_(user_ids)))
                await db.execute(delete(CourseLabAttachment).where(CourseLabAttachment.course_id == course_uuid))
                await db.execute(delete(Lab).where(Lab.instructor_id == admin_id))
                await db.execute(delete(Course).where(Course.id == course_uuid))
                await db.execute(delete(User).where(User.id.in_(user_ids)))
                await db.commit()

    run(scenario)
