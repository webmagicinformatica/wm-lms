"""Tests for app/scripts/import_course_outline.py (P9-21) against Postgres: creating a coming-soon course
from a bundle, idempotent re-runs that keep ids, quizzes only once written, recorded lessons linked from
their published course, lessons with a video kept, --replace (backup, removal, refusal when learner records
point at old lessons), published courses protected, and --dry-run (the bundle checks are in test_import_course_outline_bundle.py).

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms_test \\
        .venv/bin/python -m pytest tests/test_import_course_outline_db.py
Skipped when TEST_DATABASE_URL isn't set. Blob Storage is faked.
"""

import json
import os
import uuid

import pytest

from app.scripts.import_course_outline import ImportRefused

from tests.test_course_studio_db import _cleanup as _studio_cleanup
from tests.test_course_studio_db import _setup as _studio_setup
from tests.test_course_studio_db import run

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def _quiz(section: str) -> dict:
    return {
        "title": f"{section}: Section Quiz",
        "questions": [
            {"prompt": f"Q{i} about {section}?", "options": [f"a{i}", f"b{i}", f"c{i}", f"d{i}"], "correct": i % 4, "explanation": "Because."}
            for i in range(10)
        ],
    }


def _bundle(slug: str, *, quiz: bool = False, recorded: tuple[str, str] | None = None) -> dict:
    s1 = {
        "title": "Start here",
        "lessons": [
            {"key": f"{slug}.01", "ref": None, "title": "Welcome", "minutes": 3, "html": "<p>Welcome summary.</p>", "notes": False},
            {"key": "core-cicd.01", "ref": "core-cicd.01", "title": "What CI and CD really mean", "minutes": 5, "html": "<p>CI summary.</p>", "notes": False},
        ],
        "quiz": _quiz("Start here") if quiz else None,
        "labs": [{"key": "01-1", "title": "Lab: First workflow", "minutes": 25, "html": "<p>Steps.</p>", "full": False}],
    }
    s2 = {"title": "Going further", "lessons": [{"key": "gh-actions.03", "ref": "gh-actions.03", "title": "Triggers", "minutes": 6, "html": "<p>Triggers.</p>", "notes": False}], "quiz": None, "labs": []}
    if recorded:
        s2["lessons"].append({"key": None, "ref": None, "title": recorded[1], "minutes": 8, "html": "<p>Shared.</p>", "notes": False,
                              "reuse_from": {"course": recorded[0], "title": recorded[1]}})
    return {
        "version": 1, "slug": slug, "title": "CI/CD Test Course", "subtitle": "",
        "page": {"description": "<p>About.</p>", "highlights": ["One"], "who_this_is_for": ["Devs"], "prerequisites": ["Git"],
                 "learning_outcomes": ["Ship"], "seo_title": "CI/CD Test", "seo_description": "Learn CI/CD.", "tools": ["GitHub Actions"]},
        "exam": None, "sections": [s1, s2], "counts": {}, "built": "2026-12-13",
    }


_OWNER: dict = {}


async def _setup(db):
    admin, _ = await _studio_setup(db)
    _OWNER["id"] = admin.id  # new courses belong to the test admin, so cleanup removes them
    # a plain object: the tests expire the session, and cleanup must not lazy-load
    return type("Admin", (), {"id": admin.id})(), None


async def _cleanup(db, admin):
    from sqlalchemy import delete, select

    from app.models.course import Course, Lesson, LessonResource, Quiz, QuizResource
    from app.models.lab import Lab, LabResource
    from app.models.taxonomy import course_tools

    await db.rollback()
    ids = select(Course.id).where(Course.instructor_id == admin.id)
    await db.execute(delete(course_tools).where(course_tools.c.course_id.in_(ids)))
    await db.execute(delete(LessonResource).where(LessonResource.lesson_id.in_(select(Lesson.id).where(Lesson.instructor_id == admin.id))))
    await db.execute(delete(QuizResource).where(QuizResource.quiz_id.in_(select(Quiz.id).where(Quiz.instructor_id == admin.id))))
    await db.execute(delete(LabResource).where(LabResource.lab_id.in_(select(Lab.id).where(Lab.instructor_id == admin.id))))
    await db.commit()
    await _studio_cleanup(db, admin)


@pytest.fixture
def blob(monkeypatch):
    from app.scripts import import_course_outline as imp

    uploads: dict[str, bytes] = {}

    async def owner(db, course):
        return course.instructor_id if course is not None else _OWNER["id"]

    monkeypatch.setattr(imp, "_owner_id", owner)
    monkeypatch.setattr(imp, "upload_bytes", lambda name, data, ctype: uploads.__setitem__(name, data) or f"https://x/{name}")
    return uploads


async def _structure(db, slug):
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    from app.models.course import Course, Section, SectionLesson, SectionQuiz
    from app.models.lab import CourseLabAttachment

    db.expire_all()
    c = await db.scalar(
        select(Course).where(Course.slug == slug).options(
            selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson),
            selectinload(Course.sections).selectinload(Section.quiz_links).selectinload(SectionQuiz.quiz),
            selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
        )
    )
    return c


async def _published_course(db, admin, title):
    from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson

    c = Course(title="Docker Test", slug=f"dz-{uuid.uuid4().hex[:10]}", status=CourseStatus.PUBLISHED, instructor_id=admin.id,
               highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
    db.add(c)
    await db.flush()
    s = Section(course_id=c.id, title="CI", order=0)
    db.add(s)
    await db.flush()
    lesson = Lesson(instructor_id=admin.id, title=title, type=LessonType.VIDEO, video_url="https://example.com/v.mp4", duration_seconds=466)
    db.add(lesson)
    await db.flush()
    db.add(SectionLesson(section_id=s.id, lesson_id=lesson.id, order=0))
    await db.commit()
    return c.slug, lesson.id


def test_create_then_idempotent_update(blob):
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                rec_slug, rec_id = await _published_course(db, admin, "Docker in CI with GitHub Actions")
                logs: list[str] = []
                res = await import_outline(slug, bundle=_bundle(slug, recorded=(rec_slug, "Docker in CI with GitHub Actions")), log=logs.append)
                assert res["created"]
                c = await _structure(db, slug)
                assert c.status == CourseStatus.COMING_SOON
                assert c.seo_title == "CI/CD Test" and c.highlights == ["One"]
                assert [s.title for s in c.sections] == ["Start here", "Going further"]
                s1 = c.sections[0]
                assert [link.lesson.title for link in s1.lesson_links] == ["Welcome", "What CI and CD really mean"]
                assert s1.lesson_links[0].lesson.duration_seconds == 180
                assert s1.quiz_links == []  # no quiz until its questions exist
                lab = next(a for a in c.lab_attachments)
                assert (lab.section_id, lab.order, lab.lab.duration_seconds) == (s1.id, 2, 1500)
                linked = c.sections[1].lesson_links[1].lesson
                assert linked.id == rec_id  # the recorded lesson is linked, not copied
                ids = {link.lesson.title: link.lesson.id for s in c.sections for link in s.lesson_links}
                assert res["mapping"][f"{slug}.01"] == str(ids["Welcome"])
                assert any('"lesson_ids"' in line for line in logs)

                # re-run with notes and a quiz: same ids, updated in place, quiz after the lab
                b = _bundle(slug, quiz=True, recorded=(rec_slug, "Docker in CI with GitHub Actions"))
                b["sections"][0]["lessons"][0]["html"] = "<h2>Real notes</h2>"
                b["sections"][0]["lessons"][0]["notes"] = True
                res2 = await import_outline(slug, bundle=b, log=lambda *_: None)
                assert not res2["created"]
                c = await _structure(db, slug)
                ids2 = {link.lesson.title: link.lesson.id for s in c.sections for link in s.lesson_links}
                assert ids2 == ids
                s1 = c.sections[0]
                assert s1.lesson_links[0].lesson.body_content == "<h2>Real notes</h2>"
                assert len(s1.quiz_links) == 1 and s1.quiz_links[0].order == 3
                # an extra (older) question in the quiz is dropped on the next import (no attempts)
                from app.models.course import QuizQuestion, QuizQuestionType

                db.add(QuizQuestion(quiz_id=s1.quiz_links[0].quiz_id, type=QuizQuestionType.MCQ, prompt="Stale?",
                                    data={"options": ["a", "b"], "correct_index": 0}, order=10))
                await db.commit()
                res3 = await import_outline(slug, bundle=b, log=lambda *_: None)
                assert res3["stats"].get("quizzes updated") == 1 and "quizzes new" not in res3["stats"]
                assert res3["stats"].get("old extra questions removed") == 1
                c = await _structure(db, slug)
                assert len(c.lab_attachments) == 1
                # the published course's lesson is untouched
                assert linked.video_url == "https://example.com/v.mp4"
            finally:
                await _cleanup(db, admin)

    run(go)


def test_video_lessons_kept_and_published_courses_protected(blob):
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, LessonType
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                await import_outline(slug, bundle=_bundle(slug), log=lambda *_: None)
                c = await _structure(db, slug)
                welcome = c.sections[0].lesson_links[0].lesson
                welcome.type = LessonType.VIDEO
                welcome.video_url = "https://example.com/w.mp4"
                welcome.duration_seconds = 333
                c.status = CourseStatus.PUBLISHED
                await db.commit()
                await import_outline(slug, bundle=_bundle(slug), log=lambda *_: None)
                c = await _structure(db, slug)
                w = c.sections[0].lesson_links[0].lesson
                assert (w.type, w.video_url, w.duration_seconds) == (LessonType.VIDEO, "https://example.com/w.mp4", 333)
                assert c.status == CourseStatus.PUBLISHED  # never changed
                with pytest.raises(ImportRefused, match="PUBLISHED"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                assert blob == {}
            finally:
                await _cleanup(db, admin)

    run(go)


async def _legacy(db, admin, slug):
    """A coming-soon course with old imported content: a section with two lessons and a quiz, and a lab."""
    from app.models.course import Course, CourseStatus, Lesson, LessonType, Quiz, QuizQuestion, QuizQuestionType, Section, SectionLesson, SectionQuiz
    from app.models.lab import CourseLabAttachment, Lab

    c = Course(title="Old bootcamp", slug=slug, status=CourseStatus.COMING_SOON, instructor_id=admin.id, price=10000,
               highlights=["Old"], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
    db.add(c)
    await db.flush()
    s = Section(course_id=c.id, title="Introduction", order=0)
    keep = Section(course_id=c.id, title="Start here", order=1)
    db.add_all([s, keep])
    await db.flush()
    old = []
    for i, t in enumerate(["Application Release Overview", "Jira basics"]):
        l = Lesson(instructor_id=admin.id, title=t, type=LessonType.TEXT, body_content=f"<p>{t}</p>")
        db.add(l)
        await db.flush()
        db.add(SectionLesson(section_id=s.id, lesson_id=l.id, order=i))
        old.append(l.id)
    stale = Lesson(instructor_id=admin.id, title="Old lesson in a kept section", type=LessonType.TEXT)
    db.add(stale)
    await db.flush()
    db.add(SectionLesson(section_id=keep.id, lesson_id=stale.id, order=0))
    q = Quiz(instructor_id=admin.id, title="Old quiz")
    db.add(q)
    await db.flush()
    db.add(QuizQuestion(quiz_id=q.id, type=QuizQuestionType.MCQ, prompt="Old?", data={"options": ["a", "b"], "correct_index": 0}, order=0))
    db.add(SectionQuiz(section_id=s.id, quiz_id=q.id, order=2))
    lab = Lab(instructor_id=admin.id, title="Old lab")
    db.add(lab)
    await db.flush()
    db.add(CourseLabAttachment(course_id=c.id, lab_id=lab.id, section_id=s.id, order=3))
    from app.models.course import LessonResource, LessonResourceType, QuizResource
    from app.models.lab import LabResource, LabResourceType

    db.add(LessonResource(lesson_id=old[0], title="Slides", type=LessonResourceType.EXTERNAL_LINK, url="https://example.com/slides.pdf"))
    db.add(QuizResource(quiz_id=q.id, title="Quiz ref", type=LessonResourceType.EXTERNAL_LINK, url="https://example.com/q"))
    db.add(LabResource(lab_id=lab.id, title="Lab ref", type=LabResourceType.EXTERNAL_LINK, url="https://example.com/l"))
    await db.commit()
    return {"lessons": old + [stale.id], "quiz": q.id, "lab": lab.id}


def test_replace_refuses_when_learners_have_progress(blob):
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import Lesson
        from app.models.lesson_progress import LessonProgress
        from app.models.user import Role, User
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            learner = User(name="Learner", email=f"l-{uuid.uuid4().hex[:8]}@example.com", role=Role.STUDENT)
            db.add(learner)
            await db.commit()
            learner_id = learner.id
            try:
                old = await _legacy(db, admin, slug)
                db.add(LessonProgress(user_id=learner_id, lesson_id=old["lessons"][0]))
                await db.commit()
                with pytest.raises(ImportRefused, match="1 lesson progress"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                assert blob == {}  # refused before any backup or change
                assert await db.scalar(select(Lesson).where(Lesson.id == old["lessons"][0])) is not None
                c = await _structure(db, slug)
                assert [s.title for s in c.sections] == ["Introduction", "Start here"]
            finally:
                from sqlalchemy import delete

                await db.rollback()
                await db.execute(delete(LessonProgress).where(LessonProgress.user_id == learner_id))
                await db.execute(delete(User).where(User.id == learner_id))
                await db.commit()
                await _cleanup(db, admin)

    run(go)


def test_clear_progress_backs_up_then_deletes_progress_and_replaces(blob):
    async def go():
        import json

        from sqlalchemy import delete, func, select

        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus, Lesson, Section, SectionLesson
        from app.models.lesson_bookmark import LessonBookmark
        from app.models.lesson_progress import LessonProgress
        from app.models.user import Role, User
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            learner = User(name="Learner", email=f"l-{uuid.uuid4().hex[:8]}@example.com", role=Role.STUDENT)
            db.add(learner)
            await db.commit()
            learner_id = learner.id
            try:
                old = await _legacy(db, admin, slug)
                db.add(LessonProgress(user_id=learner_id, lesson_id=old["lessons"][0]))
                db.add(LessonBookmark(user_id=learner_id, lesson_id=old["lessons"][0]))  # CB30: cleared too
                # the second old lesson is also linked from another course: it stays, and so does its progress
                other = Course(title="Other", slug=f"{slug}-other", status=CourseStatus.COMING_SOON, instructor_id=admin.id,
                               highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
                db.add(other)
                await db.flush()
                osec = Section(course_id=other.id, title="Shared", order=0)
                db.add(osec)
                await db.flush()
                db.add(SectionLesson(section_id=osec.id, lesson_id=old["lessons"][1], order=0))
                db.add(LessonProgress(user_id=learner_id, lesson_id=old["lessons"][1]))
                await db.commit()
                # a dry run changes nothing
                await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True, dry_run=True,
                                     log=lambda *_: None)
                assert blob == {}
                assert await db.scalar(select(func.count()).select_from(LessonProgress)
                                       .where(LessonProgress.user_id == learner_id)) == 2
                stats = await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True,
                                             log=lambda *_: None)
                assert stats["stats"].get("cleared lesson progress") == 1
                assert stats["stats"].get("cleared lesson bookmarks") == 1
                (_name, data), = blob.items()
                assert [r["lesson_id"] for r in json.loads(data)["lesson_bookmarks"]] == [str(old["lessons"][0])]
                assert await db.scalar(select(func.count()).select_from(LessonBookmark)
                                       .where(LessonBookmark.user_id == learner_id)) == 0
                saved = json.loads(data)["lesson_progress"]
                assert [r["lesson_id"] for r in saved] == [str(old["lessons"][0])]
                assert [r["user_id"] for r in saved] == [str(learner_id)]
                assert list(await db.scalars(select(LessonProgress.lesson_id)
                                             .where(LessonProgress.user_id == learner_id))) == [old["lessons"][1]]
                assert await db.scalar(select(Lesson).where(Lesson.id == old["lessons"][0])) is None
                assert await db.scalar(select(Lesson).where(Lesson.id == old["lessons"][1])) is not None
            finally:
                await db.rollback()
                await db.execute(delete(LessonProgress).where(LessonProgress.user_id == learner_id))
                await db.execute(delete(LessonBookmark).where(LessonBookmark.user_id == learner_id))
                await db.execute(delete(User).where(User.id == learner_id))
                await db.commit()
                await _cleanup(db, admin)

    run(go)


def test_clear_progress_backs_up_then_deletes_quiz_attempts(blob):
    async def go():
        import json

        from sqlalchemy import delete, func, select

        from app.database import AsyncSessionLocal
        from app.models.course import Quiz
        from app.models.quiz_attempt import QuizAttempt
        from app.models.user import Role, User
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            learner = User(name="Learner", email=f"l-{uuid.uuid4().hex[:8]}@example.com", role=Role.STUDENT)
            db.add(learner)
            await db.commit()
            learner_id = learner.id
            try:
                old = await _legacy(db, admin, slug)
                db.add(QuizAttempt(quiz_id=old["quiz"], user_id=learner_id, score=1, total=1, passed=True, answers=[]))
                await db.commit()
                # without --clear-progress the attempt still refuses the run
                with pytest.raises(ImportRefused, match="1 quiz attempts"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                assert blob == {}
                # a dry run changes nothing
                await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True, dry_run=True,
                                     log=lambda *_: None)
                assert blob == {}
                assert await db.scalar(select(func.count()).select_from(QuizAttempt)
                                       .where(QuizAttempt.user_id == learner_id)) == 1
                stats = await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True,
                                             log=lambda *_: None)
                assert stats["stats"].get("cleared quiz attempts") == 1
                (_name, data), = blob.items()
                saved = json.loads(data)["quiz_attempts"]
                assert [(r["quiz_id"], r["user_id"]) for r in saved] == [(str(old["quiz"]), str(learner_id))]
                assert await db.scalar(select(func.count()).select_from(QuizAttempt)
                                       .where(QuizAttempt.user_id == learner_id)) == 0
                assert await db.scalar(select(Quiz).where(Quiz.id == old["quiz"])) is None
            finally:
                await db.rollback()
                await db.execute(delete(QuizAttempt).where(QuizAttempt.user_id == learner_id))
                await db.execute(delete(User).where(User.id == learner_id))
                await db.commit()
                await _cleanup(db, admin)

    run(go)


def test_clear_progress_backs_up_then_deletes_community_posts(blob):
    """CB39 (owner, 24 Dec): community posts on removed lessons block --replace unless --clear-progress; with it,
    each post goes with its replies, upvotes, reports and tag links, all saved in the backup first."""
    async def go():
        import json

        from sqlalchemy import delete, func, insert, select

        from app.database import AsyncSessionLocal
        from app.models.community import CommunityPost, CommunityReport, CommunityScope, CommunityUpvote
        from app.models.course import Course, CourseStatus, Lesson, Section, SectionLesson
        from app.models.taxonomy import Tag, community_post_tags
        from app.models.user import Role, User
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            learner = User(name="Learner", email=f"l-{uuid.uuid4().hex[:8]}@example.com", role=Role.STUDENT)
            db.add(learner)
            tag = Tag(name=f"t-{uuid.uuid4().hex[:8]}", slug=f"t-{uuid.uuid4().hex[:8]}")
            db.add(tag)
            await db.commit()
            learner_id, tag_id = learner.id, tag.id
            try:
                old = await _legacy(db, admin, slug)
                post = CommunityPost(scope=CommunityScope.LESSON, lesson_id=old["lessons"][0], author_id=learner_id,
                                     title="Question", body="On the old lesson")
                db.add(post)
                await db.flush()
                reply = CommunityPost(scope=CommunityScope.LESSON, parent_id=post.id, author_id=admin.id, body="Reply")
                db.add(reply)
                await db.flush()
                db.add(CommunityUpvote(post_id=reply.id, user_id=learner_id))
                db.add(CommunityReport(post_id=post.id, reporter_id=admin.id, reason="test"))
                await db.execute(insert(community_post_tags).values(community_post_id=post.id, tag_id=tag_id))
                # the second old lesson is also linked from another course: it stays, and so does its post
                other = Course(title="Other", slug=f"{slug}-other", status=CourseStatus.COMING_SOON, instructor_id=admin.id,
                               highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
                db.add(other)
                await db.flush()
                osec = Section(course_id=other.id, title="Shared", order=0)
                db.add(osec)
                await db.flush()
                db.add(SectionLesson(section_id=osec.id, lesson_id=old["lessons"][1], order=0))
                kept = CommunityPost(scope=CommunityScope.LESSON, lesson_id=old["lessons"][1], author_id=learner_id,
                                     body="On the shared lesson")
                db.add(kept)
                await db.commit()
                post_ids = {post.id, reply.id}
                # without --clear-progress the post still refuses the run
                with pytest.raises(ImportRefused, match="2 community posts"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                # a dry run changes nothing
                await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True, dry_run=True,
                                     log=lambda *_: None)
                assert blob == {}
                assert await db.scalar(select(func.count()).select_from(CommunityPost)
                                       .where(CommunityPost.id.in_(post_ids))) == 2
                stats = await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True,
                                             log=lambda *_: None)
                assert stats["stats"].get("cleared community posts") == 2
                (_name, data), = blob.items()
                saved = json.loads(data)
                assert {r["id"] for r in saved["community_posts"]} == {str(i) for i in post_ids}
                assert [r["post_id"] for r in saved["community_upvotes"]] == [str(reply.id)]
                assert [r["post_id"] for r in saved["community_reports"]] == [str(post.id)]
                assert saved["community_post_tags"] == [{"community_post_id": str(post.id), "tag_id": str(tag_id)}]
                assert await db.scalar(select(func.count()).select_from(CommunityPost)
                                       .where(CommunityPost.id.in_(post_ids))) == 0
                assert await db.scalar(select(Lesson).where(Lesson.id == old["lessons"][0])) is None
                assert await db.scalar(select(CommunityPost).where(CommunityPost.id == kept.id)) is not None
            finally:
                await db.rollback()
                await db.execute(delete(CommunityUpvote).where(CommunityUpvote.user_id == learner_id))
                await db.execute(delete(CommunityReport).where(CommunityReport.reporter_id == admin.id))
                await db.execute(delete(community_post_tags).where(community_post_tags.c.tag_id == tag_id))
                await db.execute(delete(CommunityPost).where(CommunityPost.parent_id.is_not(None),
                                                             CommunityPost.author_id.in_([learner_id, admin.id])))
                await db.execute(delete(CommunityPost).where(CommunityPost.author_id.in_([learner_id, admin.id])))
                await db.execute(delete(Tag).where(Tag.id == tag_id))
                await db.execute(delete(User).where(User.id == learner_id))
                await db.commit()
                await _cleanup(db, admin)

    run(go)


def test_replace_ignores_a_bare_render_claim_but_refuses_an_upload(blob):
    """CB30: claim_video_lessons claims every lesson without a video, the old ones too. A bare claim doesn't block
    --replace and goes with the lesson; a pipeline row with an upload still refuses the run."""
    async def go():
        import datetime as dt

        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import Lesson
        from app.models.course_studio import VideoPipelineLesson
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                old = await _legacy(db, admin, slug)
                db.add(VideoPipelineLesson(lesson_id=old["lessons"][0], upload_id=uuid.uuid4(), status="uploaded"))
                await db.commit()
                with pytest.raises(ImportRefused, match="1 video pipeline rows"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                row = await db.get(VideoPipelineLesson, old["lessons"][0])
                row.upload_id, row.status, row.claimed_at = None, "claimed", dt.datetime.now(dt.UTC)
                await db.commit()
                await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                db.expire_all()
                assert await db.scalar(select(Lesson).where(Lesson.id == old["lessons"][0])) is None
                assert await db.scalar(select(VideoPipelineLesson).where(
                    VideoPipelineLesson.lesson_id == old["lessons"][0])) is None
            finally:
                await _cleanup(db, admin)

    run(go)


def test_replace_refuses_when_a_lesson_has_a_video_track(blob):
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import LessonVideoTrack
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                old = await _legacy(db, admin, slug)
                db.add(LessonVideoTrack(lesson_id=old["lessons"][1], lang="hi", video_url="https://example.com/hi.mp4"))
                await db.commit()
                with pytest.raises(ImportRefused, match="1 lesson video tracks"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                assert blob == {}
            finally:
                await _cleanup(db, admin)

    run(go)


def test_replace_aborts_with_nothing_changed_when_the_backup_fails(blob, monkeypatch):
    async def go():
        from app.database import AsyncSessionLocal
        from app.scripts import import_course_outline as imp

        def boom(*_):
            raise RuntimeError("blob down")

        monkeypatch.setattr(imp, "upload_bytes", boom)
        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                await _legacy(db, admin, slug)
                with pytest.raises(RuntimeError, match="blob down"):
                    await imp.import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                c = await _structure(db, slug)
                assert [s.title for s in c.sections] == ["Introduction", "Start here"]
                assert sum(len(s.lesson_links) for s in c.sections) == 3 and len(c.lab_attachments) == 1
            finally:
                await _cleanup(db, admin)

    run(go)


def test_replace_backs_up_then_removes_old_structure(blob):
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import Lesson, Quiz
        from app.models.lab import Lab
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                old = await _legacy(db, admin, slug)
                # dry run: nothing changes, nothing uploaded
                await import_outline(slug, bundle=_bundle(slug), replace=True, dry_run=True, log=lambda *_: None)
                assert blob == {}
                c = await _structure(db, slug)
                assert [s.title for s in c.sections] == ["Introduction", "Start here"]

                res = await import_outline(slug, bundle=_bundle(slug), replace=True, log=lambda *_: None)
                assert len(blob) == 1
                name, data = next(iter(blob.items()))
                assert name.startswith(f"course-backups/{slug}-") and name.endswith(".json")
                snap = json.loads(data)
                assert [s["title"] for s in snap["sections"]] == ["Introduction", "Start here"]
                # every column and the attached rows are in the backup
                assert snap["course"]["price"] is not None and snap["course"]["id"]
                first = snap["sections"][0]["lessons"][0]
                assert first["body_content"] == "<p>Application Release Overview</p>" and first["created_at"]
                assert first["resources"][0]["url"] == "https://example.com/slides.pdf"
                assert snap["sections"][0]["quizzes"][0]["resources"][0]["title"] == "Quiz ref"
                assert snap["labs"][0]["resources"][0]["title"] == "Lab ref"
                assert snap["labs"][0]["attachment"]["order"] == 3
                assert snap["sections"][0]["quizzes"][0]["questions"][0]["prompt"] == "Old?"
                assert snap["labs"][0]["title"] == "Old lab"
                assert res["stats"]["removed lessons"] == 3 and res["stats"]["removed sections"] == 1

                c = await _structure(db, slug)
                assert [s.title for s in c.sections] == ["Start here", "Going further"]
                assert [link.lesson.title for link in c.sections[0].lesson_links] == ["Welcome", "What CI and CD really mean"]
                assert [a.lab.title for a in c.lab_attachments] == ["Lab: First workflow"]
                assert float(c.price) == 10000  # price and other settings are kept
                for lid in old["lessons"]:
                    assert await db.scalar(select(Lesson).where(Lesson.id == lid)) is None
                assert await db.scalar(select(Quiz).where(Quiz.id == old["quiz"])) is None
                assert await db.scalar(select(Lab).where(Lab.id == old["lab"])) is None
            finally:
                await _cleanup(db, admin)

    run(go)


def test_lessons_and_labs_used_by_another_course_are_not_edited(blob):
    """P10-12: a keyed lesson is the library's, the same in every bundle, so it is updated even when another course
    also links it; a keyless lesson another course uses, and a shared lab, are never edited from here."""
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus, Section, SectionLesson
        from app.models.lab import CourseLabAttachment
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                b = _bundle(slug)
                b["sections"][1]["lessons"][0]["key"] = None  # "Triggers" without a key
                await import_outline(slug, bundle=b, log=lambda *_: None)
                c = await _structure(db, slug)
                welcome_id = c.sections[0].lesson_links[0].lesson.id
                triggers_id = c.sections[1].lesson_links[0].lesson.id
                lab_id = c.lab_attachments[0].lab.id
                other = Course(title="Other", slug=f"imp-{uuid.uuid4().hex[:10]}", status=CourseStatus.PUBLISHED, instructor_id=admin.id,
                               highlights=[], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
                db.add(other)
                await db.flush()
                s = Section(course_id=other.id, title="Borrowed", order=0)
                db.add(s)
                await db.flush()
                db.add(SectionLesson(section_id=s.id, lesson_id=welcome_id, order=0))
                db.add(SectionLesson(section_id=s.id, lesson_id=triggers_id, order=1))
                db.add(CourseLabAttachment(course_id=other.id, lab_id=lab_id, section_id=s.id, order=2))
                await db.commit()

                b["sections"][0]["lessons"][0]["html"] = "<p>Changed.</p>"
                b["sections"][0]["lessons"][1]["html"] = "<p>CI changed.</p>"
                b["sections"][1]["lessons"][0]["html"] = "<p>Triggers changed.</p>"
                b["sections"][0]["labs"][0]["html"] = "<p>Lab changed.</p>"
                res = await import_outline(slug, bundle=b, log=lambda *_: None)
                assert res["stats"]["shared lessons left as they are"] == 1
                assert res["stats"]["shared labs left as they are"] == 1
                c = await _structure(db, slug)
                links = c.sections[0].lesson_links
                assert links[0].lesson.body_content == "<p>Changed.</p>"  # keyed: updated for every course
                assert links[1].lesson.body_content == "<p>CI changed.</p>"
                assert c.sections[1].lesson_links[0].lesson.body_content == "<p>Triggers.</p>"  # keyless and shared: kept
                assert c.lab_attachments[0].lab.description == "<p>Steps.</p>"

                # the bundle now gives "Triggers" a key: a lesson another course uses keeps no key, so it stays
                # protected on every later run
                b["sections"][1]["lessons"][0]["key"] = f"gh-{slug}.03"
                for _ in range(2):
                    res = await import_outline(slug, bundle=b, log=lambda *_: None)
                    assert res["stats"]["shared lessons left without a key"] == 1
                    assert res["stats"]["shared lessons left as they are"] == 1
                c = await _structure(db, slug)
                triggers = c.sections[1].lesson_links[0].lesson
                assert (triggers.id, triggers.key, triggers.body_content) == (triggers_id, None, "<p>Triggers.</p>")
            finally:
                await _cleanup(db, admin)

    run(go)


def test_short_labs_sit_after_the_lesson_they_practise(blob):
    """Owner, 14 Dec: lesson, lab, one or two lessons, lab. `after_lesson` places each lab; the quiz stays last."""
    async def go():
        from app.database import AsyncSessionLocal
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                b = _bundle(slug, quiz=True)
                s1 = b["sections"][0]
                s1["lessons"].append({"key": f"{slug}.03", "ref": None, "title": "Third", "minutes": 4, "html": "<p>Third.</p>", "notes": False})
                s1["labs"] = [
                    {"key": "01-1", "title": "Lab: After welcome", "minutes": 10, "after_lesson": 1, "html": "<p>A.</p>", "full": True},
                    {"key": "01-2", "title": "Lab: After third", "minutes": 12, "after_lesson": 3, "html": "<p>B.</p>", "full": True},
                ]
                await import_outline(slug, bundle=b, log=lambda *_: None)
                c = await _structure(db, slug)
                s = c.sections[0]
                items = [(link.order, link.lesson.title) for link in s.lesson_links]
                items += [(a.order, a.lab.title) for a in c.lab_attachments if a.section_id == s.id]
                items += [(q.order, "quiz") for q in s.quiz_links]
                assert [t for _, t in sorted(items)] == [
                    "Welcome", "Lab: After welcome", "What CI and CD really mean", "Third", "Lab: After third", "quiz"]
                assert len({o for o, _ in items}) == len(items)  # no two items share an order

                # renamed, same key (P10-02): the same lab is renamed in place
                lab_ids = {a.lab.title: a.lab_id for a in c.lab_attachments}
                s1["labs"][0]["title"] = "Lab: Renamed by key"
                await import_outline(slug, bundle=b, log=lambda *_: None)
                c = await _structure(db, slug)
                assert {a.lab.title: a.lab_id for a in c.lab_attachments}["Lab: Renamed by key"] == lab_ids["Lab: After welcome"]
                s1["labs"][0]["title"] = "Lab: After welcome"
                await import_outline(slug, bundle=b, log=lambda *_: None)

                # re-import without --replace after a lab was replaced (new title and key): the old lab moves after
                # everything, before the quiz
                s1["labs"][0]["title"] = "Lab: Renamed"
                s1["labs"][0]["key"] = "01-9"
                logs: list[str] = []
                await import_outline(slug, bundle=b, log=logs.append)
                c = await _structure(db, slug)
                s = c.sections[0]
                items = [(link.order, link.lesson.title) for link in s.lesson_links]
                items += [(a.order, a.lab.title) for a in c.lab_attachments if a.section_id == s.id]
                items += [(q.order, "quiz") for q in s.quiz_links]
                assert [t for _, t in sorted(items)] == [
                    "Welcome", "Lab: Renamed", "What CI and CD really mean", "Third", "Lab: After third", "Lab: After welcome", "quiz"]
                assert len({o for o, _ in items}) == len(items)
                assert any("Lab: After welcome" in line and "not in the bundle" in line for line in logs)
            finally:
                await _cleanup(db, admin)

    run(go)


async def _published_youtube(db, admin, slug):
    """OC3: an old Published course on YouTube: a lesson whose only video is a YouTube link (claimed by
    claim_youtube_lessons, so its pipeline row keeps the YouTube id), a lesson with another (non-YouTube) video, and
    a lab with a YouTube video."""
    import datetime as dt

    from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson
    from app.models.course_studio import VideoPipelineLesson
    from app.models.lab import CourseLabAttachment, Lab, VideoPipelineLab

    c = Course(title="Old AI course", slug=slug, status=CourseStatus.PUBLISHED, instructor_id=admin.id, price=99,
               highlights=["Old"], includes=[], who_this_is_for=[], prerequisites=[], learning_outcomes=[])
    db.add(c)
    await db.flush()
    s = Section(course_id=c.id, title="Old module", order=0)
    db.add(s)
    await db.flush()
    yt = Lesson(instructor_id=admin.id, title="Old YouTube lesson", type=LessonType.VIDEO,
                video_url="https://www.youtube.com/watch?v=abcdefghijk", duration_seconds=600)
    blob_lesson = Lesson(instructor_id=admin.id, title="Old Blob lesson", type=LessonType.VIDEO,
                         video_url="https://example.com/v.mp4", duration_seconds=300)
    db.add_all([yt, blob_lesson])
    await db.flush()
    db.add(SectionLesson(section_id=s.id, lesson_id=yt.id, order=0))
    db.add(SectionLesson(section_id=s.id, lesson_id=blob_lesson.id, order=1))
    db.add(VideoPipelineLesson(lesson_id=yt.id, youtube_id="abcdefghijk", status="claimed",
                               claimed_at=dt.datetime.now(dt.UTC)))
    lab = Lab(instructor_id=admin.id, title="Old YouTube lab", video_url="https://youtu.be/abcdefghijk")
    db.add(lab)
    await db.flush()
    # a lab whose walkthrough already came off the site (P8-40): no video, its YouTube id only on the pipeline row
    cleared = Lab(instructor_id=admin.id, title="Old cleared lab")
    db.add(cleared)
    await db.flush()
    db.add(CourseLabAttachment(course_id=c.id, lab_id=lab.id, section_id=s.id, order=2))
    db.add(CourseLabAttachment(course_id=c.id, lab_id=cleared.id, section_id=s.id, order=3))
    db.add(VideoPipelineLab(lab_id=cleared.id, youtube_id="clearedlab0"))
    await db.commit()
    return {"yt": yt.id, "blob": blob_lesson.id, "lab": lab.id, "cleared": cleared.id, "course": c.id}


def test_rebuild_published_replaces_youtube_only_lessons_and_keeps_the_rest(blob):
    """OC3: --rebuild-published runs the replace on a Published course; YouTube-only lessons and labs are deleted
    after the backup (links and pipeline rows saved), a lesson with another video is only unlinked, and
    status, price and enrolments stay. Without the flag the Published guard is unchanged."""
    async def go():
        from sqlalchemy import delete, func, select

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson
        from app.models.course_studio import VideoPipelineLesson
        from app.models.enrollment import Enrollment
        from app.models.lab import Lab
        from app.models.lesson_progress import LessonProgress
        from app.models.user import Role, User
        from app.scripts.import_course_outline import import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            learner = User(name="Learner", email=f"l-{uuid.uuid4().hex[:8]}@example.com", role=Role.STUDENT)
            db.add(learner)
            await db.commit()
            learner_id = learner.id
            try:
                old = await _published_youtube(db, admin, slug)
                db.add(Enrollment(user_id=learner_id, course_id=old["course"]))
                db.add(LessonProgress(user_id=learner_id, lesson_id=old["yt"]))
                await db.commit()

                # without the flag: refused, nothing changed
                with pytest.raises(ImportRefused, match="PUBLISHED"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True,
                                         log=lambda *_: None)
                # a dry run with the flag: nothing changed, nothing uploaded
                lines: list = []
                await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True,
                                     rebuild_published=True, dry_run=True, log=lines.append)
                assert blob == {}
                assert any("1 YouTube-only lessons and 1 YouTube-only labs" in str(x) for x in lines)
                assert await db.scalar(select(Lesson).where(Lesson.id == old["yt"])) is not None

                res = await import_outline(slug, bundle=_bundle(slug), replace=True, clear_progress=True,
                                           rebuild_published=True, log=lambda *_: None)
                (_name, data), = blob.items()
                snap = json.loads(data)
                assert [r["video_url"] for r in snap["youtube_lessons"]] == ["https://www.youtube.com/watch?v=abcdefghijk"]
                assert [r["video_url"] for r in snap["youtube_labs"]] == ["https://youtu.be/abcdefghijk"]
                assert [r["youtube_id"] for r in snap["video_pipeline_lessons"]] == ["abcdefghijk"]
                assert [r["youtube_id"] for r in snap["video_pipeline_labs"]] == ["clearedlab0"]
                assert [r["lesson_id"] for r in snap["lesson_progress"]] == [str(old["yt"])]
                assert res["stats"]["removed YouTube-only lessons (in the backup)"] == 1
                assert res["stats"]["removed YouTube-only labs (in the backup)"] == 1

                db.expire_all()
                assert await db.scalar(select(Lesson).where(Lesson.id == old["yt"])) is None
                assert await db.scalar(select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id == old["yt"])) is None
                assert await db.scalar(select(Lab).where(Lab.id == old["lab"])) is None
                # a lesson with any other video is never deleted: only unlinked
                assert await db.scalar(select(Lesson).where(Lesson.id == old["blob"])) is not None
                c = await _structure(db, slug)
                assert [s.title for s in c.sections] == ["Start here", "Going further"]
                assert old["blob"] not in {link.lesson_id for s in c.sections for link in s.lesson_links}
                assert c.status == CourseStatus.PUBLISHED and float(c.price) == 99
                assert await db.scalar(select(func.count()).select_from(Enrollment)
                                       .where(Enrollment.course_id == old["course"])) == 1
            finally:
                await db.rollback()
                await db.execute(delete(LessonProgress).where(LessonProgress.user_id == learner_id))
                await db.execute(delete(Enrollment).where(Enrollment.user_id == learner_id))
                await db.execute(delete(User).where(User.id == learner_id))
                await db.commit()
                await _cleanup(db, admin)

    run(go)


def test_rebuild_published_needs_replace_and_keeps_youtube_lessons_with_an_upload(blob):
    """OC3: the flag needs replace; a YouTube lesson that already has a pipeline upload is not YouTube-only, so
    its pipeline row still refuses the run."""
    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course_studio import VideoPipelineLesson
        from app.scripts.import_course_outline import BundleError, import_outline

        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            slug = f"imp-{uuid.uuid4().hex[:10]}"
            try:
                old = await _published_youtube(db, admin, slug)
                with pytest.raises(BundleError, match="only works with replace"):
                    await import_outline(slug, bundle=_bundle(slug), rebuild_published=True, log=lambda *_: None)
                row = await db.get(VideoPipelineLesson, old["yt"])
                row.upload_id, row.status = uuid.uuid4(), "uploaded"
                await db.commit()
                with pytest.raises(ImportRefused, match="video pipeline rows"):
                    await import_outline(slug, bundle=_bundle(slug), replace=True, rebuild_published=True,
                                         log=lambda *_: None)
                assert blob == {}
            finally:
                await _cleanup(db, admin)

    run(go)
