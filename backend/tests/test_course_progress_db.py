"""Labs and quizzes count toward course progress (P10-22, P10-25, owner 20 Dec 2026), against Postgres:

- a course's items are its lessons, its labs (in a section or "Additional labs") and its section quizzes;
- a lab is done once marked done (PUT /api/labs/{id}/progress), a quiz once passed in a real attempt
  (a practice run or a failed attempt doesn't count);
- the certificate is issued only when every item is done, by whichever item finishes the course;
- un-marking a lab lowers the percent, but an issued certificate stays.

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_course_progress_db.py
Skipped when TEST_DATABASE_URL isn't set.
"""

import asyncio
import os
import uuid
from decimal import Decimal
from unittest.mock import patch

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


def test_labs_and_quizzes_count_toward_progress_and_certificate():
    async def scenario():
        from sqlalchemy import delete, select

        from app.core.security import create_token
        from app.database import AsyncSessionLocal
        from app.models.certificate import Certificate
        from app.models.course import (
            Course, CourseStatus, Lesson, LessonType, Quiz, QuizQuestion, QuizQuestionType, Section, SectionLesson,
            SectionQuiz,
        )
        from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
        from app.models.lab import CourseLabAttachment, Lab
        from app.models.lab_progress import LabProgress
        from app.models.lesson_progress import LessonProgress
        from app.models.milestone import MilestoneAward
        from app.models.points_ledger import PointsLedgerEntry
        from app.models.quiz_attempt import QuizAttempt
        from app.models.user import Role, User

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin = User(name="Admin", email=f"cp-admin-{tag}@example.com", role=Role.ADMIN)
            learner = User(name="Learner", email=f"cp-learner-{tag}@example.com", role=Role.STUDENT)
            db.add_all([admin, learner])
            await db.flush()
            course = Course(
                title="Progress", slug=f"progress-{tag}", price=Decimal("99"), status=CourseStatus.PUBLISHED,
                instructor_id=admin.id, certificate_enabled=True,
            )
            other = Course(
                title="Other", slug=f"progress-other-{tag}", price=Decimal("99"), status=CourseStatus.PUBLISHED,
                instructor_id=admin.id,
            )
            db.add_all([course, other])
            await db.flush()
            section = Section(course_id=course.id, title="One", order=0)
            lesson = Lesson(instructor_id=admin.id, title="Lesson", type=LessonType.TEXT, body_content="<p>x</p>")
            quiz = Quiz(instructor_id=admin.id, title="Quiz")
            lab_a = Lab(instructor_id=admin.id, title="Lab in section")
            lab_b = Lab(instructor_id=admin.id, title="Additional lab")
            lab_other = Lab(instructor_id=admin.id, title="Other course's lab")
            db.add_all([section, lesson, quiz, lab_a, lab_b, lab_other])
            await db.flush()
            question = QuizQuestion(
                quiz_id=quiz.id, type=QuizQuestionType.TRUE_FALSE, prompt="True?", data={"correct": True}, order=0
            )
            db.add_all([
                question,
                SectionLesson(section_id=section.id, lesson_id=lesson.id, order=0),
                SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=1),
                CourseLabAttachment(course_id=course.id, section_id=section.id, lab_id=lab_a.id, order=2),
                CourseLabAttachment(course_id=course.id, section_id=None, lab_id=lab_b.id, order=0),
                CourseLabAttachment(course_id=other.id, section_id=None, lab_id=lab_other.id, order=0),
                Enrollment(
                    user_id=learner.id, course_id=course.id, source=EnrollmentSource.MANUAL,
                    status=EnrollmentStatus.ACTIVE,
                ),
            ])
            await db.commit()
            ids = dict(
                course=course.id, other=other.id, lesson=lesson.id, quiz=quiz.id, question=question.id,
                lab_a=lab_a.id, lab_b=lab_b.id, lab_other=lab_other.id, learner=learner.id, admin=admin.id,
            )
            auth = {"Authorization": f"Bearer {create_token(learner.id, 'STUDENT', 'access', has_phone=True)}"}
            cid = str(ids["course"])

            async def detail(client):
                r = await client.get(f"/api/catalog/courses/progress-{tag}", headers=auth)
                assert r.status_code == 200, r.text
                return r.json()

            async def percent(client):
                r = await client.get("/api/student/enrollments", headers=auth)
                assert r.status_code == 200, r.text
                (row,) = [e for e in r.json() if e["course_id"] == cid]
                return row["progress"]

            async def submit(client, answer: bool, practice: bool):
                r = await client.post(
                    f"/api/quizzes/{ids['quiz']}/submit?course_id={cid}", headers=auth,
                    json={"answers": [{"question_id": str(ids["question"]), "answer": answer}], "is_practice": practice},
                )
                assert r.status_code == 200, r.text
                return r.json()

            try:
                with (
                    patch("app.services.certificate.upload_bytes", return_value="blob://cert.pdf"),
                    patch("app.services.certificate.trigger_email"),
                    patch("app.api.routes.catalog.course_progress_saved"),
                ):
                    async with _client() as client:
                        d = await detail(client)
                        assert (d["lesson_count"], d["lab_count"], d["quiz_count"]) == (1, 2, 1)
                        assert (d["completed_lesson_count"], d["completed_lab_count"], d["completed_quiz_count"]) == (0, 0, 0)
                        assert (await percent(client))["percent"] == 0.0

                        # Lesson done: 1 of 4, no certificate (labs and the quiz are left).
                        r = await client.put(
                            f"/api/lessons/{ids['lesson']}/progress?course_id={cid}", headers=auth,
                            json={"completed": True},
                        )
                        assert r.status_code == 200 and r.json()["certificates_issued"] == []
                        assert (await percent(client))["percent"] == 25.0

                        # A lab needs its course; one from another course is refused.
                        r = await client.put(f"/api/labs/{ids['lab_a']}/progress", headers=auth, json={"completed": True})
                        assert r.status_code == 422
                        r = await client.put(
                            f"/api/labs/{ids['lab_other']}/progress?course_id={cid}", headers=auth,
                            json={"completed": True},
                        )
                        assert r.status_code == 400

                        for lab in ("lab_a", "lab_b"):
                            r = await client.put(
                                f"/api/labs/{ids[lab]}/progress?course_id={cid}", headers=auth, json={"completed": True}
                            )
                            assert r.status_code == 200, r.text
                            assert r.json()["certificates_issued"] == []
                        # Marking twice keeps one row.
                        r = await client.put(
                            f"/api/labs/{ids['lab_a']}/progress?course_id={cid}", headers=auth, json={"completed": True}
                        )
                        assert r.status_code == 200
                        progress = await percent(client)
                        assert progress == {
                            "completed_lessons": 1, "completed_labs": 2, "completed_quizzes": 0, "percent": 75.0,
                        }

                        r = await client.get(f"/api/labs/{ids['lab_a']}/content?course_id={cid}", headers=auth)
                        assert r.status_code == 200 and r.json()["completed"] is True

                        # A preview quiz is open with any course_id: a pass through a course it isn't part of
                        # doesn't count there, and the attempt records no course.
                        await db.execute(Quiz.__table__.update().where(Quiz.id == ids["quiz"]).values(is_preview=True))
                        await db.commit()
                        r = await client.post(
                            f"/api/quizzes/{ids['quiz']}/submit?course_id={ids['other']}", headers=auth,
                            json={"answers": [{"question_id": str(ids["question"]), "answer": True}]},
                        )
                        assert r.status_code == 200, r.text
                        # No certificate or My Learning entry for the unrelated course. (The pass itself counts for
                        # the course that has the quiz, like a shared lesson: it's the same quiz.)
                        assert r.json()["passed"] is True and r.json()["certificates_issued"] == []
                        attempt_courses = list(
                            await db.scalars(select(QuizAttempt.course_id).where(QuizAttempt.user_id == ids["learner"]))
                        )
                        assert attempt_courses == [None]
                        await db.execute(delete(QuizAttempt).where(QuizAttempt.user_id == ids["learner"]))
                        await db.execute(Quiz.__table__.update().where(Quiz.id == ids["quiz"]).values(is_preview=False))
                        await db.commit()

                        # A practice pass and a failed real attempt don't count.
                        assert (await submit(client, True, practice=True))["certificates_issued"] == []
                        assert (await submit(client, False, practice=False))["certificates_issued"] == []
                        assert (await percent(client))["percent"] == 75.0

                        # The real pass finishes the course and issues the certificate.
                        result = await submit(client, True, practice=False)
                        assert result["passed"] is True
                        assert len(result["certificates_issued"]) == 1
                        d = await detail(client)
                        assert (d["completed_lesson_count"], d["completed_lab_count"], d["completed_quiz_count"]) == (1, 2, 1)
                        assert d["sections"][0]["quizzes"][0]["completed"] is True
                        assert {lab["id"]: lab["completed"] for lab in d["labs"]} == {
                            str(ids["lab_a"]): True, str(ids["lab_b"]): True,
                        }
                        assert (await percent(client))["percent"] == 100.0

                        summaries = (await client.get("/api/student/enrollment-summaries", headers=auth)).json()
                        (row,) = [s for s in summaries if s["course_id"] == cid]
                        assert (row["lesson_count"], row["lab_count"], row["quiz_count"]) == (1, 2, 1)
                        assert (row["completed_count"], row["completed_labs"], row["completed_quizzes"]) == (1, 2, 1)
                        assert row["percent"] == 100.0

                        # Un-marking a lab lowers the percent; the issued certificate stays.
                        r = await client.put(
                            f"/api/labs/{ids['lab_b']}/progress?course_id={cid}", headers=auth, json={"completed": False}
                        )
                        assert r.status_code == 200
                        assert (await percent(client))["percent"] == 75.0
                        # Holding the certificate still allows a review, though the course is now below 100%.
                        r = await client.get(f"/api/student/courses/{cid}/review", headers=auth)
                        assert r.status_code == 200 and r.json()["eligible"] is True
                    certificates = list(
                        await db.scalars(select(Certificate).where(Certificate.user_id == ids["learner"]))
                    )
                    assert [c.course_id for c in certificates] == [ids["course"]]
            finally:
                await db.rollback()
                lab_ids = [ids["lab_a"], ids["lab_b"], ids["lab_other"]]
                course_ids = [ids["course"], ids["other"]]
                user_ids = [ids["learner"], ids["admin"]]
                await db.execute(delete(Certificate).where(Certificate.user_id.in_(user_ids)))
                await db.execute(delete(PointsLedgerEntry).where(PointsLedgerEntry.user_id.in_(user_ids)))
                await db.execute(delete(MilestoneAward).where(MilestoneAward.user_id.in_(user_ids)))
                await db.execute(delete(LabProgress).where(LabProgress.user_id.in_(user_ids)))
                await db.execute(delete(LessonProgress).where(LessonProgress.user_id.in_(user_ids)))
                await db.execute(delete(QuizAttempt).where(QuizAttempt.user_id.in_(user_ids)))
                await db.execute(delete(Enrollment).where(Enrollment.user_id.in_(user_ids)))
                await db.execute(delete(CourseLabAttachment).where(CourseLabAttachment.course_id.in_(course_ids)))
                await db.execute(delete(SectionLesson).where(SectionLesson.lesson_id == ids["lesson"]))
                await db.execute(delete(SectionQuiz).where(SectionQuiz.quiz_id == ids["quiz"]))
                await db.execute(delete(QuizQuestion).where(QuizQuestion.quiz_id == ids["quiz"]))
                await db.execute(delete(Lab).where(Lab.id.in_(lab_ids)))
                await db.execute(delete(Quiz).where(Quiz.id == ids["quiz"]))
                await db.execute(delete(Lesson).where(Lesson.id == ids["lesson"]))
                await db.execute(delete(Section).where(Section.course_id.in_(course_ids)))
                await db.execute(delete(Course).where(Course.id.in_(course_ids)))
                await db.execute(delete(User).where(User.id.in_(user_ids)))
                await db.commit()

    run(scenario)
