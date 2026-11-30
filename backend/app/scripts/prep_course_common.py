"""Shared create-or-update logic for the written exam-prep courses
(create_aws_cloud_practitioner_prep.py, create_azure_fundamentals_az_900_prep.py).

A prep course is described by plain data: course-page copy, then one section per
official exam domain, each with written lessons (HTML) and a quiz. `sync_prep_course`
makes the database match that data:

- the course is found by slug and updated in place (or created as COMING_SOON, free);
- sections are matched by title, lessons by title inside their section, quizzes by
  title, quiz questions by position, so re-running never duplicates anything and
  keeps ids (and therefore learner progress and quiz attempts) stable;
- the course is linked to its certification (CertificationCourse) if the
  certification exists, otherwise a warning is printed and the link is skipped.

Nothing is ever deleted: a section, lesson or quiz that was removed from the data
is reported as "not in the script any more" and left alone.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from sqlalchemy import func, select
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


@dataclass
class Q:
    """One multiple-choice question: prompt, four options, index of the right one, explanation."""

    prompt: str
    options: list[str]
    correct: int
    explanation: str


@dataclass
class PrepSection:
    title: str  # the official exam domain name, exactly as in data/mock_tests/<slug>.json
    lessons: list[tuple[str, str]]  # (title, html body)
    quiz: list[Q] = field(default_factory=list)


def _minutes(html: str) -> int:
    words = len(re.sub(r"<[^>]+>", " ", html).split())
    return max(3, round(words / 170))  # reading + thinking time for exam-prep notes


def _check(sections: list[PrepSection]) -> None:
    for s in sections:
        for q in s.quiz:
            assert len(q.options) == 4 and 0 <= q.correct < 4, q.prompt
            assert len(set(q.options)) == 4, q.prompt
        if s.quiz:
            assert len(s.quiz) == 5, f"{s.title}: expected 5 quiz questions"
        assert s.lessons, s.title


async def sync_prep_course(
    *,
    slug: str,
    copy: dict,
    category_slugs: list[str],
    tools: list[str],
    sections: list[PrepSection],
    cert_slug: str,
    cert_stage: str = "Exam prep",
) -> None:
    _check(sections)
    async with AsyncSessionLocal() as db:
        ref = await db.scalar(select(Course).where(Course.slug == "ai-for-beginners"))
        owner_id = ref.instructor_id if ref else await db.scalar(select(User.id).where(User.role == Role.ADMIN).limit(1))
        if owner_id is None:
            raise SystemExit("No admin user found to own the course; run the seed first.")

        category = None
        for cat_slug in category_slugs:
            category = await db.scalar(select(Category).where(Category.slug == cat_slug))
            if category:
                break
        if category is None:
            print(f"warning: none of the categories {category_slugs} exist; the course is left uncategorised.")

        course = await db.scalar(select(Course).where(Course.slug == slug).options(selectinload(Course.tools)))
        created = course is None
        if created:
            course = Course(title=copy["title"], slug=slug, instructor_id=owner_id)
            db.add(course)
            await db.flush()
            await db.refresh(course, attribute_names=["tools"])
        course.title = copy["title"]
        # New courses start as Coming soon (written lessons only; videos not
        # recorded yet). Re-running never changes the status an admin set.
        if created:
            course.status = CourseStatus.COMING_SOON
        course.price = 0
        course.currency = "INR"
        course.included_in_subscription = True
        course.certificate_enabled = True
        if category is not None:
            course.category_id = category.id
        for key in ("description", "highlights", "who_this_is_for", "prerequisites", "learning_outcomes", "seo_title", "seo_description"):
            setattr(course, key, copy[key])
        new_tools = await update_mixed_tools(db, list(course.tools), tools, None)
        if new_tools is not None:
            course.tools = new_tools
        await db.flush()

        existing_sections = {
            s.title: s
            for s in (
                await db.scalars(
                    select(Section)
                    .where(Section.course_id == course.id)
                    .options(selectinload(Section.lesson_links).selectinload(SectionLesson.lesson), selectinload(Section.quiz_links).selectinload(SectionQuiz.quiz))
                )
            ).all()
        }
        stats = {"lessons": 0, "quizzes": 0, "questions": 0}
        first_lesson = True
        for s_order, spec in enumerate(sections):
            section = existing_sections.pop(spec.title, None)
            if section is None:
                section = Section(course_id=course.id, title=spec.title, order=s_order)
                db.add(section)
                await db.flush()
                await db.refresh(section, attribute_names=["lesson_links", "quiz_links"])
            section.order = s_order

            by_title = {l.lesson.title: l for l in section.lesson_links}
            for l_order, (title, body) in enumerate(spec.lessons):
                link = by_title.pop(title, None)
                if link is None:
                    lesson = Lesson(instructor_id=owner_id, title=title, type=LessonType.TEXT)
                    db.add(lesson)
                    await db.flush()
                    link = SectionLesson(section_id=section.id, lesson_id=lesson.id, order=l_order)
                    db.add(link)
                else:
                    lesson = link.lesson
                lesson.type = LessonType.TEXT
                lesson.body_content = body
                lesson.duration_seconds = _minutes(body) * 60
                lesson.is_preview = first_lesson
                first_lesson = False
                link.order = l_order
                stats["lessons"] += 1
            for title in by_title:
                print(f"note: lesson '{title}' is no longer in the script; left in place.")

            if spec.quiz:
                quiz_title = f"{spec.title}: Section Quiz"
                link = next((q for q in section.quiz_links if q.quiz.title == quiz_title), None)
                if link is None:
                    quiz = Quiz(instructor_id=owner_id, title=quiz_title)
                    db.add(quiz)
                    await db.flush()
                    db.add(SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=0))
                    await db.refresh(quiz, attribute_names=["questions"])
                else:
                    quiz = link.quiz
                quiz.description = f"Five questions on the exam domain “{spec.title}”, each explained."
                quiz.duration_seconds = 8 * 60
                old = sorted(
                    (await db.scalars(select(QuizQuestion).where(QuizQuestion.quiz_id == quiz.id))).all(),
                    key=lambda q: q.order,
                )
                for q_order, q in enumerate(spec.quiz):
                    row = old[q_order] if q_order < len(old) else QuizQuestion(quiz_id=quiz.id)
                    row.type = QuizQuestionType.MCQ
                    row.prompt = q.prompt
                    row.data = {"options": q.options, "correct_index": q.correct}
                    row.explanation = q.explanation
                    row.order = q_order
                    if q_order >= len(old):
                        db.add(row)
                    stats["questions"] += 1
                stats["quizzes"] += 1
        for title in existing_sections:
            print(f"note: section '{title}' is no longer in the script; left in place.")
        await db.flush()

        cert = await db.scalar(select(Certification).where(Certification.slug == cert_slug))
        if cert is None:
            print(f"warning: certification '{cert_slug}' does not exist; skipped linking the course to it.")
        else:
            link = await db.scalar(
                select(CertificationCourse).where(
                    CertificationCourse.certification_id == cert.id, CertificationCourse.course_id == course.id
                )
            )
            if link is None:
                top = await db.scalar(
                    select(func.max(CertificationCourse.order)).where(CertificationCourse.certification_id == cert.id)
                )
                db.add(
                    CertificationCourse(
                        certification_id=cert.id, course_id=course.id, order=(top + 1) if top is not None else 0, stage=cert_stage
                    )
                )
                print(f"linked to certification '{cert_slug}' as '{cert_stage}'.")
            else:
                print(f"already linked to certification '{cert_slug}' (stage left as '{link.stage}').")

        await db.commit()
        print(
            f"{'created' if created else 'updated'} {slug}: {len(sections)} sections, "
            f"{stats['lessons']} lessons, {stats['quizzes']} quizzes ({stats['questions']} questions)"
        )
        print(f"page: /courses/{slug}")


def tip(text: str) -> str:
    return f"<blockquote><p><strong>Exam tip.</strong> {text}</p></blockquote>"


def trap(text: str) -> str:
    return f"<blockquote><p><strong>Common trap.</strong> {text}</p></blockquote>"


def table(head: list[str], rows: list[list[str]]) -> str:
    th = "".join(f"<th>{h}</th>" for h in head)
    body = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f"<table><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table>"


def code(text: str) -> str:
    from html import escape

    return f"<pre><code>{escape(text.strip(chr(10)))}</code></pre>"
