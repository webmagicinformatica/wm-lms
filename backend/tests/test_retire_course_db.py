"""app/scripts/retire_course.py (CB29, owner decision 23 Dec "Rebuild main one, retire short one"):
dry run changes nothing; --apply archives the old course, moves certification, exam-domain, learning-path
and featured links to the main course without duplicates, and enrols the old course's active learners in
the main course at no charge (once)."""

import os
import uuid
from decimal import Decimal

import pytest

from tests.test_course_studio_db import run

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def test_retire_course_dry_run_then_apply():
    async def go():
        from sqlalchemy import delete, func, select

        from app.database import AsyncSessionLocal
        from app.models.certification import Certification, CertificationCourse
        from app.models.course import Course, CourseStatus
        from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
        from app.models.homepage import FeaturedCourse
        from app.models.learning_path import LearningPath, LearningPathCourse
        from app.models.user import Role, User
        from app.scripts.retire_course import run as retire

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin = User(name="Retire Admin", email=f"rc-admin-{tag}@example.com", role=Role.ADMIN)
            learners = [User(name=f"L{i}", email=f"rc-l{i}-{tag}@example.com", role=Role.STUDENT) for i in range(3)]
            db.add_all([admin, *learners])
            await db.flush()

            def course(slug, status):
                return Course(title=slug, slug=slug, status=status, instructor_id=admin.id, price=Decimal("0"),
                              highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])

            old = course(f"rc-old-{tag}", CourseStatus.COMING_SOON)
            main = course(f"rc-main-{tag}", CourseStatus.COMING_SOON)
            db.add_all([old, main])
            await db.flush()
            cert_a = Certification(title="A", slug=f"rc-cert-a-{tag}", exam_domains=[
                {"name": "D1", "weight_percent": 50, "course_id": str(old.id)},
                {"name": "D2", "weight_percent": 50, "course_id": None}])
            cert_b = Certification(title="B", slug=f"rc-cert-b-{tag}", exam_domains=[])
            path = LearningPath(title="P", slug=f"rc-path-{tag}")
            db.add_all([cert_a, cert_b, path])
            await db.flush()
            db.add_all([
                CertificationCourse(certification_id=cert_a.id, course_id=old.id, order=1),
                CertificationCourse(certification_id=cert_b.id, course_id=old.id, order=1),
                CertificationCourse(certification_id=cert_b.id, course_id=main.id, order=2),  # already linked
                LearningPathCourse(learning_path_id=path.id, course_id=old.id, order=1),
                FeaturedCourse(course_id=old.id, order=99),
                Enrollment(user_id=learners[0].id, course_id=old.id, source=EnrollmentSource.FREE),
                Enrollment(user_id=learners[1].id, course_id=old.id, source=EnrollmentSource.FREE),
                Enrollment(user_id=learners[1].id, course_id=main.id, source=EnrollmentSource.MANUAL),
                Enrollment(user_id=learners[2].id, course_id=old.id, source=EnrollmentSource.FREE,
                           status=EnrollmentStatus.REVOKED),
            ])
            await db.commit()
            ids = {"old": old.id, "main": main.id, "a": cert_a.id, "b": cert_b.id, "path": path.id,
                   "users": [u.id for u in [admin, *learners]]}

        async def count(model, **where):
            async with AsyncSessionLocal() as s:
                q = select(func.count()).select_from(model)
                for k, v in where.items():
                    q = q.where(getattr(model, k) == v)
                return await s.scalar(q)

        try:
            await retire(f"rc-old-{tag}", f"rc-main-{tag}", apply=False)
            assert await count(CertificationCourse, course_id=ids["old"]) == 2
            assert await count(Enrollment, course_id=ids["main"]) == 1
            async with AsyncSessionLocal() as s:
                assert (await s.get(Course, ids["old"])).status == CourseStatus.COMING_SOON

            await retire(f"rc-old-{tag}", f"rc-main-{tag}", apply=True)
            async with AsyncSessionLocal() as s:
                assert (await s.get(Course, ids["old"])).status == CourseStatus.ARCHIVED
                assert (await s.get(Course, ids["main"])).status == CourseStatus.COMING_SOON
                a = await s.get(Certification, ids["a"])
                assert [d["course_id"] for d in a.exam_domains] == [str(ids["main"]), None]
            assert await count(CertificationCourse, course_id=ids["old"]) == 0
            assert await count(CertificationCourse, certification_id=ids["a"], course_id=ids["main"]) == 1
            assert await count(CertificationCourse, certification_id=ids["b"], course_id=ids["main"]) == 1
            assert await count(LearningPathCourse, learning_path_id=ids["path"], course_id=ids["main"]) == 1
            assert await count(FeaturedCourse, course_id=ids["old"]) == 0
            assert await count(FeaturedCourse, course_id=ids["main"]) == 1
            # learner 0 gains access, learner 1 already had it, learner 2 was revoked in the old course
            assert await count(Enrollment, course_id=ids["main"]) == 2
            assert await count(Enrollment, course_id=ids["main"], user_id=ids["users"][1]) == 1
            assert await count(Enrollment, course_id=ids["main"], user_id=ids["users"][3]) == 0
            assert await count(Enrollment, course_id=ids["old"]) == 3  # old enrolments are kept

            await retire(f"rc-old-{tag}", f"rc-main-{tag}", apply=True)  # re-run is a no-op
            assert await count(Enrollment, course_id=ids["main"]) == 2
            assert await count(CertificationCourse, certification_id=ids["b"]) == 1

            with pytest.raises(SystemExit):
                await retire(f"rc-old-{tag}", f"rc-old-{tag}", apply=True)
        finally:
            async with AsyncSessionLocal() as s:
                cids = [ids["old"], ids["main"]]
                await s.execute(delete(Enrollment).where(Enrollment.course_id.in_(cids)))
                await s.execute(delete(FeaturedCourse).where(FeaturedCourse.course_id.in_(cids)))
                await s.execute(delete(LearningPathCourse).where(LearningPathCourse.learning_path_id == ids["path"]))
                await s.execute(delete(CertificationCourse).where(
                    CertificationCourse.certification_id.in_([ids["a"], ids["b"]])))
                await s.execute(delete(LearningPath).where(LearningPath.id == ids["path"]))
                await s.execute(delete(Certification).where(Certification.id.in_([ids["a"], ids["b"]])))
                await s.execute(delete(Course).where(Course.id.in_(cids)))
                await s.execute(delete(User).where(User.id.in_(ids["users"])))
                await s.commit()

    run(go)
