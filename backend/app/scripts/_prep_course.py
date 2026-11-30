"""Shared engine for the written exam-prep course scripts (create_<course>.py).

A prep course is plain data: course-page copy, one section per official exam
domain, written lessons (HTML) and a short quiz per section. `build_course`
creates or updates it idempotently:

- the course is found by slug and its copy refreshed in place;
- sections are matched by title, lessons by title inside their section and
  each section's quiz by title, so re-running updates text in place and never
  duplicates anything (ids stay stable, so learner progress is kept);
- quiz questions are rewritten in place by position;
- the course is linked to each certification (CertificationCourse) if the
  link is missing; a certification that doesn't exist is skipped with a
  printed warning.

Lessons are TEXT lessons (no video): the lesson viewer shows body_content.
"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.certification import Certification, CertificationCourse
from app.models.course import (
    Course,
    CourseStatus,
    Lesson,
    LessonType,
    Quiz,
    QuizQuestion,
    QuizQuestionType,
    Section,
    SectionLesson,
    SectionQuiz,
)
from app.models.taxonomy import Category
from app.models.user import Role, User
from app.services.taxonomy import update_mixed_tools


def L(title: str, minutes: int, body: str) -> dict:
    """A written lesson."""
    return {"title": title, "minutes": minutes, "body": body.strip()}


def Q(prompt: str, options: list[str], correct_index: int, explanation: str) -> dict:
    """A multiple-choice quiz question with an explanation of the answer."""
    assert len(options) == 4 and 0 <= correct_index < 4, prompt
    return {"prompt": prompt, "options": options, "correct_index": correct_index, "explanation": explanation}


async def _owner_id(db) -> object:
    ref = await db.scalar(select(Course).where(Course.slug == "ai-for-beginners"))
    if ref is not None:
        return ref.instructor_id
    owner = await db.scalar(select(User.id).where(User.role == Role.ADMIN).limit(1))
    if owner is None:
        raise RuntimeError("no admin user found to own the course")
    return owner


async def build_course(spec: dict) -> None:
    """spec keys: slug, title, category_slug, copy (description, highlights, who_this_is_for, prerequisites,
    learning_outcomes, seo_title, seo_description, tools), sections [{title, lessons [L], quiz [Q]}],
    certifications [slug], stage."""
    slug = spec["slug"]
    copy = spec["copy"]
    async with AsyncSessionLocal() as db:
        owner_id = await _owner_id(db)
        course = await db.scalar(select(Course).where(Course.slug == slug).options(selectinload(Course.tools)))
        created = course is None
        if created:
            category = await db.scalar(select(Category).where(Category.slug == spec["category_slug"]))
            if category is None:
                print(f"WARNING: category '{spec['category_slug']}' not found; course created without a category")
            course = Course(
                title=spec["title"], slug=slug, price=0, currency="INR", instructor_id=owner_id,
                category_id=category.id if category else None,
            )
            db.add(course)
            await db.flush()
            await db.refresh(course, attribute_names=["tools"])
        elif course.category_id is None:
            category = await db.scalar(select(Category).where(Category.slug == spec["category_slug"]))
            if category is not None:
                course.category_id = category.id

        course.title = spec["title"]
        # New courses start as Coming soon (written lessons only; videos not
        # recorded yet). Re-running never changes the status an admin set.
        if created:
            course.status = CourseStatus.COMING_SOON
        course.price = 0
        course.included_in_subscription = True
        course.certificate_enabled = True
        for key in ("description", "highlights", "who_this_is_for", "prerequisites", "learning_outcomes", "seo_title", "seo_description"):
            setattr(course, key, copy[key])
        tools = await update_mixed_tools(db, list(course.tools), copy["tools"], None)
        if tools is not None:
            course.tools = tools
        await db.flush()

        sections = {s.title: s for s in (await db.scalars(select(Section).where(Section.course_id == course.id))).all()}
        n_lessons = n_questions = 0
        first = True
        for s_order, sdata in enumerate(spec["sections"]):
            section = sections.get(sdata["title"])
            if section is None:
                section = Section(course_id=course.id, title=sdata["title"], order=s_order)
                db.add(section)
                await db.flush()
            section.order = s_order

            links = (await db.scalars(
                select(SectionLesson).where(SectionLesson.section_id == section.id).options(selectinload(SectionLesson.lesson))
            )).all()
            by_title = {link.lesson.title: link for link in links}
            for l_order, ldata in enumerate(sdata["lessons"]):
                link = by_title.get(ldata["title"])
                if link is None:
                    lesson = Lesson(instructor_id=owner_id, title=ldata["title"], type=LessonType.TEXT)
                    db.add(lesson)
                    await db.flush()
                    link = SectionLesson(section_id=section.id, lesson_id=lesson.id, order=l_order)
                    db.add(link)
                    link.lesson = lesson
                lesson = link.lesson
                lesson.body_content = ldata["body"]
                lesson.duration_seconds = ldata["minutes"] * 60
                lesson.is_preview = first
                link.order = l_order
                first = False
                n_lessons += 1

            quiz_title = f"{sdata['title']}: check your understanding"
            if sdata.get("quiz"):
                qlink = await db.scalar(
                    select(SectionQuiz).where(SectionQuiz.section_id == section.id).options(selectinload(SectionQuiz.quiz).selectinload(Quiz.questions))
                )
                if qlink is None:
                    quiz = Quiz(instructor_id=owner_id, title=quiz_title)
                    db.add(quiz)
                    await db.flush()
                    qlink = SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=0)
                    db.add(qlink)
                    await db.refresh(quiz, attribute_names=["questions"])
                    qlink.quiz = quiz
                quiz = qlink.quiz
                quiz.title = quiz_title
                quiz.description = "Five original questions on this exam domain. Each answer is explained."
                quiz.duration_seconds = 6 * 60
                existing_q = list(quiz.questions)
                for i, qd in enumerate(sdata["quiz"]):
                    data = {"options": qd["options"], "correct_index": qd["correct_index"]}
                    if i < len(existing_q):
                        row = existing_q[i]
                    else:
                        row = QuizQuestion(quiz_id=quiz.id, type=QuizQuestionType.MCQ, prompt="", data=data, order=i)
                        db.add(row)
                    row.type = QuizQuestionType.MCQ
                    row.prompt = qd["prompt"]
                    row.data = data
                    row.explanation = qd["explanation"]
                    row.order = i
                    n_questions += 1
                for extra in existing_q[len(sdata["quiz"]):]:
                    await db.delete(extra)
            await db.flush()

        await db.commit()
        print(f"{'created' if created else 'updated'} {slug} ({course.id}): {len(spec['sections'])} sections, {n_lessons} lessons, {n_questions} quiz questions")

        # Link to the certification(s).
        for cert_slug in spec["certifications"]:
            cert = await db.scalar(select(Certification).where(Certification.slug == cert_slug))
            if cert is None:
                print(f"WARNING: certification '{cert_slug}' not found; skipped linking {slug} to it")
                continue
            link = await db.scalar(
                select(CertificationCourse).where(
                    CertificationCourse.certification_id == cert.id, CertificationCourse.course_id == course.id
                )
            )
            if link is not None:
                print(f"already linked to certification {cert_slug} (stage: {link.stage or 'none'})")
                continue
            last = await db.scalar(
                select(CertificationCourse.order).where(CertificationCourse.certification_id == cert.id)
                .order_by(CertificationCourse.order.desc()).limit(1)
            )
            db.add(CertificationCourse(
                certification_id=cert.id, course_id=course.id, order=(last + 1) if last is not None else 0, stage=spec["stage"]
            ))
            await db.commit()
            print(f"linked to certification {cert_slug} (stage: {spec['stage']})")
        print(f"page: /courses/{slug}")


def readiness_lesson(slug: str, exam_name: str, domains: list[str], tips: str) -> dict:
    """The closing lesson that sends the learner to the mock test pack and the free readiness check."""
    rows = "".join(f"<li>{d}</li>" for d in domains)
    return L("Check your readiness", 6, f"""
<p>You have worked through every exam domain. Before you book {exam_name}, find out where you really stand.</p>
<h3>Step 1: take the free readiness check</h3>
<p>The free readiness check is 15 questions in 20 minutes, drawn across all the exam domains. You get an overall
readiness score and a breakdown by domain, so you can see exactly which parts of this course to revisit.
Open <a href="/mock-tests/{slug}">the {exam_name} mock tests</a> and choose <strong>Free readiness check</strong>.</p>
<h3>Step 2: turn the result into a study plan</h3>
<p>The domains in this course use the same names as the mock tests, so a weak domain points straight to a course section:</p>
<ul>{rows}</ul>
<p>Re-read the lessons for your weakest domain, redo its section quiz, then retake the check.</p>
<h3>Step 3: practise full exams</h3>
<p>The full practice exams on the <a href="/mock-tests/{slug}">mock tests page</a> are timed and explained question by
question. Book the real exam when your practice scores stay consistently above the pass mark, not after one lucky run.</p>
{tips}
""")
