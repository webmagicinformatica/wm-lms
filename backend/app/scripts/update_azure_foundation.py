"""Completes the Azure Foundation course page (P9-15, owner 13 Dec 2026).

The 42 video lessons came from the video pipeline; this adds everything else a
course page needs, matching Docker: Zero to Pro:

- course-page copy (description, highlights, audience, prerequisites, outcomes,
  SEO) and tools, with the official Azure service icons (Microsoft allows them
  in training material, labelled with the service name) for tools that have no
  icon yet;
- the cover image (data/course_images/azure-foundation.jpg, house style);
- lesson 1 as a free preview;
- one quiz per section, 10 questions each (data/azure_foundation/quizzes.json);
- guided labs in the learner's own free Azure account (data/azure_foundation/labs.json).

Safe to re-run: quizzes are matched by title ("<section>: Section Quiz") and
questions by position, labs by title within the course, so re-running updates
them in place and keeps learner progress. Nothing is deleted.

Usage: python -m app.scripts.update_azure_foundation
"""

import asyncio
import hashlib
import json
import pathlib

from sqlalchemy import delete, select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, Quiz, QuizQuestion, QuizQuestionType, Section, SectionLesson, SectionQuiz
from app.models.lab import CourseLabAttachment, Lab, LabResource
from app.services.storage import upload_bytes
from app.services.taxonomy import update_mixed_tools

SLUG = "azure-foundation"
DATA = pathlib.Path(__file__).parent / "data"
HERE = DATA / "azure_foundation"


def load() -> tuple[dict, dict, dict]:
    page = json.loads((HERE / "page.json").read_text())
    quizzes = json.loads((HERE / "quizzes.json").read_text())
    labs = json.loads((HERE / "labs.json").read_text())
    for section, qs in quizzes.items():
        assert len(qs) == 10, f"{section}: expected 10 questions"
        for q in qs:
            assert len(q["options"]) == 4 and len(set(q["options"])) == 4, q["prompt"]
            assert 0 <= q["correct"] < 4 and q["explanation"].strip(), q["prompt"]
    for section, items in labs.items():
        for lab in items:
            assert lab["title"].strip() and lab["html"].strip() and 5 <= lab["minutes"] <= 180, lab.get("title")
            a = lab.get("after_lesson")
            assert a is None or (isinstance(a, int) and not isinstance(a, bool) and a >= 1), lab.get("title")
    return page, quizzes, labs


async def _upload(name: str, data: bytes, content_type: str) -> str:
    return await asyncio.to_thread(upload_bytes, name, data, content_type)


async def main() -> None:
    page, quizzes, labs = load()
    async with AsyncSessionLocal() as db:
        course = await db.scalar(
            select(Course)
            .where(Course.slug == SLUG)
            .options(
                selectinload(Course.tools),
                selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson),
                selectinload(Course.sections).selectinload(Section.quiz_links).selectinload(SectionQuiz.quiz),
                selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
            )
        )
        if course is None:
            raise SystemExit(f"course {SLUG} not found")

        # Course page copy and tools (with icons for tools that have none).
        for key in ("description", "highlights", "who_this_is_for", "prerequisites", "learning_outcomes", "seo_title", "seo_description"):
            setattr(course, key, page[key])
        tools = await update_mixed_tools(db, list(course.tools), page["tools"], None)
        if tools is not None:
            course.tools = tools
            for tool in tools:
                svg = HERE / "icons" / f"{tool.slug}.svg"
                if not tool.icon_url and svg.exists():
                    data = svg.read_bytes()
                    tool.icon_url = await _upload(f"tool-icons/{tool.slug}-{hashlib.sha256(data).hexdigest()[:10]}.svg", data, "image/svg+xml")
                    print(f"icon: {tool.name}")

        # Cover image.
        cover = DATA / "course_images" / f"{SLUG}.jpg"
        if cover.exists():
            data = cover.read_bytes()
            course.thumbnail_url = await _upload(f"course-images/{SLUG}-{hashlib.sha256(data).hexdigest()[:10]}.jpg", data, "image/jpeg")

        sections = sorted(course.sections, key=lambda s: s.order)
        by_title = {s.title: s for s in sections}
        missing = [t for t in [*quizzes, *labs] if t not in by_title]
        if missing:
            raise SystemExit(f"sections not in the course: {sorted(set(missing))}")

        # Lesson 1 is a free preview.
        first = min(sections[0].lesson_links, key=lambda link: link.order)
        first.lesson.is_preview = True

        stats = {"quizzes": 0, "questions": 0, "labs new": 0, "labs updated": 0}
        owner_id = course.instructor_id

        # Guided labs: short labs, each right after the lesson it practises (`after_lesson`, 1-based; owner, 14 Dec).
        # A section's lessons and labs are numbered together; the quiz goes last. Labs of this course that are no
        # longer in labs.json are deleted (owner, 15 Dec), with their resources; a lab another course also uses is
        # only detached from this one.
        existing = {a.lab.title: a for a in course.lab_attachments}
        wanted = {spec["title"] for items in labs.values() for spec in items}
        stats["labs deleted"] = 0
        for title, attachment in list(existing.items()):
            if title in wanted:
                continue
            lab_id = attachment.lab_id
            await db.delete(attachment)
            del existing[title]
            await db.flush()
            if await db.scalar(select(CourseLabAttachment.id).where(CourseLabAttachment.lab_id == lab_id).limit(1)) is None:
                await db.execute(delete(LabResource).where(LabResource.lab_id == lab_id))
                await db.execute(delete(Lab).where(Lab.id == lab_id))
            stats["labs deleted"] += 1
        lab_orders: dict = {}
        for section in sections:
            items = labs.get(section.title, [])
            links = sorted(section.lesson_links, key=lambda link: link.order)
            n = len(links)
            order = 0
            placed = [(spec, spec.get("after_lesson") if isinstance(spec.get("after_lesson"), int) and 1 <= spec["after_lesson"] <= n else n)
                      for spec in items]
            seq: list = []
            for li, link in enumerate(links, start=1):
                seq.append(("lesson", link))
                seq += [("lab", spec) for spec, a in placed if a == li]
            seq += [("lab", spec) for spec, a in placed if a == 0]
            for kind, item in seq:
                if kind == "lesson":
                    item.order = order
                else:
                    spec = item
                    attachment = existing.get(spec["title"])
                    if attachment is None:
                        lab = Lab(instructor_id=owner_id, title=spec["title"])
                        db.add(lab)
                        await db.flush()
                        attachment = CourseLabAttachment(course_id=course.id, lab_id=lab.id, section_id=section.id, order=order)
                        db.add(attachment)
                        stats["labs new"] += 1
                    else:
                        lab = attachment.lab
                        attachment.section_id = section.id
                        attachment.order = order
                        stats["labs updated"] += 1
                    lab.description = spec["html"]
                    lab.duration_seconds = spec["minutes"] * 60
                    lab.is_preview = spec.get("key") == "setup"
                    lab_orders.setdefault(section.id, []).append(order)
                order += 1

        # One quiz per section, last in the section (after the lessons and the lab).
        for title, qs in quizzes.items():
            section = by_title[title]
            quiz_title = f"{title}: Section Quiz"
            link = next((q for q in section.quiz_links if q.quiz.title == quiz_title), None)
            last = max([ll.order for ll in section.lesson_links] + lab_orders.get(section.id, [-1]), default=-1)
            if link is None:
                quiz = Quiz(instructor_id=owner_id, title=quiz_title)
                db.add(quiz)
                await db.flush()
                db.add(SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=last + 1))
            else:
                quiz = link.quiz
                link.order = last + 1
            quiz.description = f"Ten questions on “{title}”, each answer explained."
            quiz.duration_seconds = 15 * 60
            old = sorted((await db.scalars(select(QuizQuestion).where(QuizQuestion.quiz_id == quiz.id))).all(), key=lambda q: q.order)
            for order, q in enumerate(qs):
                row = old[order] if order < len(old) else QuizQuestion(quiz_id=quiz.id)
                row.type = QuizQuestionType.MCQ
                row.prompt = q["prompt"]
                row.data = {"options": q["options"], "correct_index": q["correct"]}
                row.explanation = q["explanation"]
                row.order = order
                if order >= len(old):
                    db.add(row)
                stats["questions"] += 1
            stats["quizzes"] += 1

        await db.commit()
        print(f"{SLUG}: page copy, {len(page['tools'])} tools, cover, preview lesson; " + ", ".join(f"{v} {k}" for k, v in stats.items()))


if __name__ == "__main__":
    asyncio.run(main())
