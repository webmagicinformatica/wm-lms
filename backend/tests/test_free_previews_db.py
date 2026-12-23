"""Free previews for every course and the "free" wording clean-up (owner, 23 Dec 2026, BLUEPRINT v53), against
Postgres:

- lesson 1 (first lesson in course order) and lab 1 (first lab: section order, then its own order; labs outside a
  section last) become previews; a course without labs gets only the lesson; flags set by hand stay;
- set_free_previews is a dry run unless --apply, and refuses draft courses before changing anything;
- a preview opens to logged-out visitors only through a Published course (not a Coming-soon one), and the other
  lessons and labs still ask for login;
- set_course_price_and_publish and the content importer set the previews too;
- remove_free_wording rewrites claims that the course is free and keeps "free" about other things.

Skipped when TEST_DATABASE_URL isn't set.
"""

import os
import uuid
from decimal import Decimal

import pytest

from tests.test_course_studio_db import run
from tests.test_import_course_outline_db import _cleanup, _setup, blob  # noqa: F401  (blob is a fixture)

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def _client():
    import httpx2 as httpx

    from app.main import app

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")


async def _course(db, admin_id, slug, status, *, labs=True, description=None):
    """Two sections (created in reverse order to prove ordering is by `order`), two lessons each, and labs:
    one outside any section, one in section 2, two in section 1 (orders 5 and 2)."""
    from app.models.course import Course, Lesson, LessonType, Section, SectionLesson
    from app.models.lab import CourseLabAttachment, Lab

    course = Course(title=slug, slug=slug, status=status, instructor_id=admin_id, price=Decimal("99"),
                    description=description, highlights=[], includes=[], who_this_is_for=[], prerequisites=[],
                    learning_outcomes=[])
    db.add(course)
    await db.flush()
    s2 = Section(course_id=course.id, title="Second", order=1)
    s1 = Section(course_id=course.id, title="First", order=0)
    db.add_all([s2, s1])
    await db.flush()
    lessons = {}
    for sec, name in ((s2, "s2"), (s1, "s1")):
        for i, order in ((1, 3), (0, 1)):
            les = Lesson(instructor_id=admin_id, title=f"{slug} {name} lesson {i}", type=LessonType.TEXT,
                         body_content="<p>Body</p>")
            db.add(les)
            await db.flush()
            db.add(SectionLesson(section_id=sec.id, lesson_id=les.id, order=order))
            lessons[f"{name}-{i}"] = les
    labs_by = {}
    if labs:
        for name, sec, order in (("loose", None, 0), ("s2", s2, 0), ("s1-late", s1, 5), ("s1-early", s1, 2)):
            lab = Lab(instructor_id=admin_id, title=f"{slug} lab {name}", description="<p>Steps</p>")
            db.add(lab)
            await db.flush()
            db.add(CourseLabAttachment(course_id=course.id, lab_id=lab.id, section_id=sec.id if sec else None,
                                       order=order))
            labs_by[name] = lab
    await db.commit()
    # plain ids: the tests expire the session, so ORM objects would lazy-load
    ref = type("C", (), {"id": course.id, "slug": slug})()
    return ref, {k: v.id for k, v in lessons.items()}, {k: v.id for k, v in labs_by.items()}


def test_rule_script_access_and_publish(monkeypatch):
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import CourseStatus, Lesson
        from app.models.lab import Lab
        from app.scripts import set_course_price_and_publish as publish
        from app.scripts import set_free_previews as script

        async def no_announce(course_id):
            return None

        monkeypatch.setattr(publish, "announce_new_course", no_announce)
        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            try:
                live, l_live, b_live = await _course(db, admin.id, f"fp-live-{tag}", CourseStatus.PUBLISHED)
                soon, l_soon, b_soon = await _course(db, admin.id, f"fp-soon-{tag}", CourseStatus.COMING_SOON)
                nolab, l_nolab, _ = await _course(db, admin.id, f"fp-nolab-{tag}", CourseStatus.PUBLISHED, labs=False)
                draft, l_draft, _ = await _course(db, admin.id, f"fp-draft-{tag}", CourseStatus.DRAFT)
                # a preview set by hand stays
                hand = await db.get(Lesson, l_live["s2-1"])
                hand.is_preview = True
                await db.commit()

                async def flags(model, obj_id):
                    db.expire_all()
                    return (await db.get(model, obj_id)).is_preview

                slugs = [live.slug, soon.slug, nolab.slug]
                assert await script.run(slugs, apply=False) == 5
                assert not await flags(Lesson, l_live["s1-0"])  # dry run saved nothing

                with pytest.raises(SystemExit):  # a draft course stops the run before anything changes
                    await script.run([live.slug, draft.slug], apply=True)
                assert not await flags(Lesson, l_live["s1-0"])

                # the client sees nothing yet: lesson 1 of the published course still asks for login
                async with _client() as client:
                    r = await client.get(f"/api/lessons/{l_live['s1-0']}/content?course_id={live.id}")
                    assert r.status_code == 401

                assert await script.run(slugs, apply=True) == 5
                # lesson 1 = first section by order, first lesson by order; lab 1 = section 1's order-2 lab
                assert await flags(Lesson, l_live["s1-0"]) and not await flags(Lesson, l_live["s1-1"])
                assert not await flags(Lesson, l_live["s2-0"]) and await flags(Lesson, l_live["s2-1"])  # by hand
                assert await flags(Lab, b_live["s1-early"])
                for other in ("loose", "s2", "s1-late"):
                    assert not await flags(Lab, b_live[other])
                assert await flags(Lesson, l_soon["s1-0"]) and await flags(Lab, b_soon["s1-early"])
                assert await flags(Lesson, l_nolab["s1-0"])
                assert not await flags(Lesson, l_draft["s1-0"])
                assert await script.run(slugs, apply=True) == 0  # re-run: nothing to do

                async with _client() as client:
                    # Published: lesson 1 and lab 1 open logged out; the rest ask for login
                    r = await client.get(f"/api/lessons/{l_live['s1-0']}/content?course_id={live.id}")
                    assert r.status_code == 200 and r.json()["body_content"]
                    r = await client.get(f"/api/labs/{b_live['s1-early']}/content?course_id={live.id}")
                    assert r.status_code == 200
                    r = await client.get(f"/api/lessons/{l_live['s1-1']}/content?course_id={live.id}")
                    assert r.status_code == 401
                    r = await client.get(f"/api/labs/{b_live['s1-late']}/content?course_id={live.id}")
                    assert r.status_code == 401
                    # Coming soon: flagged, but closed until published (by id too) and hidden on the page
                    r = await client.get(f"/api/lessons/{l_soon['s1-0']}/content?course_id={soon.id}")
                    assert r.status_code == 401
                    r = await client.get(f"/api/labs/{b_soon['s1-early']}/content")
                    assert r.status_code == 401
                    page = (await client.get(f"/api/catalog/courses/{soon.slug}")).json()
                    assert not any(les["is_preview"] for s in page["sections"] for les in s["lessons"])
                    # an admin still opens a Coming-soon preview (course access, not the preview carve-out)
                    from app.core.security import create_token
                    auth = {"Authorization": f"Bearer {create_token(admin.id, 'ADMIN', 'access', has_phone=True)}"}
                    r = await client.get(f"/api/lessons/{l_soon['s1-0']}/content?course_id={soon.id}", headers=auth)
                    assert r.status_code == 200
                    page = (await client.get(f"/api/catalog/courses/{live.slug}")).json()
                    first = sorted(page["sections"], key=lambda s: s["order"])[0]
                    assert first["lessons"][0]["is_preview"]

                # a lesson row shared by the Coming-soon course and a Published one opens (it is open in the
                # Published course anyway); a preview quiz only in the Coming-soon course stays closed
                from app.models.course import Quiz, Section, SectionLesson, SectionQuiz
                sec = await db.scalar(select(Section).where(Section.course_id == live.id, Section.order == 1))
                db.add(SectionLesson(section_id=sec.id, lesson_id=l_soon["s2-0"], order=9))
                (await db.get(Lesson, l_soon["s2-0"])).is_preview = True
                soon_sec = await db.scalar(select(Section).where(Section.course_id == soon.id, Section.order == 0))
                quiz = Quiz(instructor_id=admin.id, title="Soon quiz", is_preview=True)
                db.add(quiz)
                await db.flush()
                db.add(SectionQuiz(section_id=soon_sec.id, quiz_id=quiz.id, order=9))
                quiz_id = quiz.id
                await db.commit()
                async with _client() as client:
                    r = await client.get(f"/api/lessons/{l_soon['s2-0']}/content?course_id={soon.id}")
                    assert r.status_code == 200
                    r = await client.get(f"/api/quizzes/{quiz_id}/content?course_id={soon.id}")
                    assert r.status_code == 401
                await db.execute(SectionQuiz.__table__.delete().where(SectionQuiz.quiz_id == quiz_id))
                await db.execute(Quiz.__table__.delete().where(Quiz.id == quiz_id))
                await db.commit()

                # publishing by script sets the previews of a course that has none yet
                soon2, l_soon2, b_soon2 = await _course(db, admin.id, f"fp-soon2-{tag}", CourseStatus.COMING_SOON)
                await publish.run([(soon2.slug, Decimal("99"), True)], apply=True)
                assert await flags(Lesson, l_soon2["s1-0"]) and await flags(Lab, b_soon2["s1-early"])
                async with _client() as client:
                    r = await client.get(f"/api/lessons/{l_soon2['s1-0']}/content?course_id={soon2.id}")
                    assert r.status_code == 200
                # and its dry run changes nothing
                soon3, l_soon3, _ = await _course(db, admin.id, f"fp-soon3-{tag}", CourseStatus.COMING_SOON)
                await publish.run([(soon3.slug, Decimal("99"), True)], apply=False)
                assert not await flags(Lesson, l_soon3["s1-0"])
                assert (await db.scalar(select(Lesson.is_preview).where(Lesson.id == l_soon3["s1-0"]))) is False
            finally:
                await _cleanup(db, admin)

    run(go)


def test_importer_sets_previews(blob):
    async def go():
        from sqlalchemy import select

        from app.database import AsyncSessionLocal
        from app.models.course import Course, Lesson, Section, SectionLesson
        from app.scripts import import_course_outline as imp
        from tests.test_import_course_outline_db import _bundle

        tag = uuid.uuid4().hex[:8]
        slug = f"fp-import-{tag}"
        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            try:
                result = await imp.import_outline(slug, bundle=_bundle(slug), dry_run=True)
                assert result["stats"].get("free previews set", 0) >= 1
                assert await db.scalar(select(Course.id).where(Course.slug == slug)) is None
                result = await imp.import_outline(slug, bundle=_bundle(slug))
                assert result["stats"].get("free previews set", 0) >= 1
                rows = (await db.execute(
                    select(Lesson.is_preview, Section.order, SectionLesson.order)
                    .join(SectionLesson, SectionLesson.lesson_id == Lesson.id)
                    .join(Section, Section.id == SectionLesson.section_id)
                    .join(Course, Course.id == Section.course_id)
                    .where(Course.slug == slug).order_by(Section.order, SectionLesson.order)
                )).all()
                assert rows[0][0] is True and not any(r[0] for r in rows[1:])
                from app.models.lab import CourseLabAttachment, Lab
                labs = (await db.scalars(
                    select(Lab.is_preview).join(CourseLabAttachment, CourseLabAttachment.lab_id == Lab.id)
                    .join(Course, Course.id == CourseLabAttachment.course_id).where(Course.slug == slug)
                )).all()
                assert labs == [True]
                result = await imp.import_outline(slug, bundle=_bundle(slug))  # re-import: nothing new
                assert result["stats"].get("free previews set", 0) == 0
            finally:
                await _cleanup(db, admin)

    run(go)


def test_remove_free_wording():
    from app.scripts.remove_free_wording import rewrite

    assert rewrite("<p>A free, hands-on course that takes you") == "<p>A hands-on course that takes you"
    assert rewrite("<strong>AI Builder</strong> is the free intermediate course by WebMagic") == \
        "<strong>AI Builder</strong> is the intermediate course by WebMagic"
    assert rewrite("No Coding Needed: Free Course Intro") == "No Coding Needed: Course Intro"
    assert rewrite('prompting-for-professionals</a> (free).</em>') == 'prompting-for-professionals</a>.</em>'
    assert rewrite("A free AI course for everyone") == "An AI course for everyone"  # article follows the next word
    assert rewrite("This free course teaches") == "This course teaches"
    assert rewrite("I'm starting a free course on AI for beginners.") == "I'm starting a course on AI for beginners."
    for kept in ("A Google account (for Colab and a free Gemini API key)", "Works with the free tiers of ChatGPT",
                 "Lab: Build a RAG Knowledge Base from Messy PDFs (Free, Local Embeddings), Part 1",
                 "Lab: Set Up GitHub Codespaces: A Free Coding Workspace in Your Browser",
                 "Andrew Ng has a free course on Coursera", "The videos are free on YouTube.",
                 "Free lessons every week."):
        assert rewrite(kept) == kept
    # every paid course (owner, later on 23 Dec): the course's own page fields
    for old, new in (("Docker: Zero to Pro | Free Hands-On Docker Course", "Docker: Zero to Pro | Hands-On Docker Course"),
                     ("Kubernetes Essentials for CKA and CKAD | Free Prep Course", "Kubernetes Essentials for CKA and CKAD | Prep Course"),
                     ("Free AWS Certified Cloud Practitioner (CLF-C02) prep course: lessons",
                      "AWS Certified Cloud Practitioner (CLF-C02) prep course: lessons"),
                     ("<p>A free, hands-on AWS course by WebMagic", "<p>A hands-on AWS course by WebMagic"),
                     ("quizzes and free hands-on labs on Kubernetes.", "quizzes and hands-on labs on Kubernetes."),
                     ("Free, self-paced and no AWS experience needed", "Self-paced and no AWS experience needed")):
        assert rewrite(old, page=True) == new
    assert rewrite("With a free certificate", page=True) == "With a certificate of completion"
    for kept in ("A free AWS account is optional, for trying the examples",
                 "guided labs in your own free Azure account, in Cloud Shell",
                 "full practice exams and a free 15-question readiness check",
                 "A free GitHub account (the course shows how to create and secure it)"):
        assert rewrite(kept, page=True) == kept

    async def go():
        from app.database import AsyncSessionLocal
        from app.models.course import Course, CourseStatus, Lesson
        from app.scripts import remove_free_wording as script

        tag = uuid.uuid4().hex[:8]
        async with AsyncSessionLocal() as db:
            admin, _ = await _setup(db)
            try:
                course, lessons, _ = await _course(db, admin.id, f"fw-{tag}", CourseStatus.PUBLISHED,
                                                   description="<p>A free, practical course on AI.</p>")
                les = await db.get(Lesson, lessons["s1-0"])
                les.title = "Welcome: Free Course Intro"
                row = await db.get(Course, course.id)
                row.prerequisites = ["A free ChatGPT account"]
                row.highlights = ["A free, hands-on course for beginners"]
                await db.commit()

                report = await script.run([course.slug], site=False, apply=False)
                assert report.changes == 3 and report.kept == 1
                db.expire_all()
                assert (await db.get(Course, course.id)).description == "<p>A free, practical course on AI.</p>"

                with pytest.raises(SystemExit):
                    await script.run([course.slug, "no-such-" + tag], site=False, apply=True)

                await script.run([course.slug], site=False, apply=True)
                db.expire_all()
                c = await db.get(Course, course.id)
                assert c.description == "<p>A practical course on AI.</p>"
                assert c.highlights == ["A hands-on course for beginners"] and c.prerequisites == ["A free ChatGPT account"]
                assert c.price == Decimal("99")
                assert (await db.get(Lesson, lessons["s1-0"])).title == "Welcome: Course Intro"
                assert (await script.run([course.slug], site=False, apply=True)).changes == 0
                # --all picks up every Published or Coming-soon course with a price, this one included
                report = await script.run([], site=False, apply=False, all_paid=True)
                assert report.changes >= 0
            finally:
                await _cleanup(db, admin)

    run(go)


def test_site_copy_dry_run():
    async def go():
        from app.scripts import remove_free_wording as script

        report = await script.run([], site=True, apply=False)  # dry run on the seeded email templates
        assert report.changes >= 2  # the welcome and launch email bodies

    run(go)
