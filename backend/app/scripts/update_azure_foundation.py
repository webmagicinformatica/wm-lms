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
questions by position, labs by their stable key ("azure-foundation.lab-<key>",
P10-02) and then by title within the course (a title match is given the key),
so re-running updates them in place and keeps learner progress.

Labs of this course that are no longer in labs.json are deleted (owner, 15 Dec),
except a lab that has a video (video_url, a pipeline upload or a video track):
that one is only detached from the course, with a warning, and kept.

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
from app.services.content_keys import keyed, lab_key, labs_with_video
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
        # A section's lessons and labs are numbered together; the quiz goes last. Each lab in labs.json is matched
        # by key first, then by title (P10-02). Labs of this course that are no longer in labs.json are deleted
        # (owner, 15 Dec), with their resources; a lab another course also uses, or one that has a video, is only
        # detached from this one.
        specs = [spec for items in labs.values() for spec in items]
        by_key = {a.lab.key: a for a in course.lab_attachments if a.lab.key}
        att_by_title = {a.lab.title: a for a in course.lab_attachments}
        wanted_keys = {k for spec in specs if (k := lab_key(SLUG, spec.get("key")))}
        key_holder = await keyed(db, Lab, wanted_keys)  # key -> lab id, any course
        matched: dict[int, CourseLabAttachment] = {}  # id(spec) -> attachment
        for spec in specs:
            k = lab_key(SLUG, spec.get("key"))
            a = by_key.get(k) if k else None
            if a is None:
                cand = att_by_title.get(spec["title"])
                if cand is not None and cand not in matched.values() and (
                    cand.lab.key is None or cand.lab.key == k or cand.lab.key not in wanted_keys
                ):
                    a = cand
                    if k and cand.lab.key not in (None, k) and k not in key_holder:
                        # labs.json changed this lab's key (the old one is gone from it): same lab, new key
                        print(f"note: lab {spec['title']!r} key changed {cand.lab.key!r} -> {k!r}")
                        cand.lab.key = None
            if a is not None:
                matched[id(spec)] = a
        keep = list(matched.values())
        gone = [a for a in course.lab_attachments if a not in keep]
        with_video = await labs_with_video(db, [a.lab_id for a in gone])
        stats["labs deleted"] = 0
        for attachment in gone:
            lab_id, title = attachment.lab_id, attachment.lab.title
            await db.delete(attachment)
            await db.flush()
            if lab_id in with_video:
                print(f"warning: lab {title!r} ({lab_id}) is not in labs.json but has a video: detached from the course, not deleted")
                stats["labs with a video detached (kept)"] = stats.get("labs with a video detached (kept)", 0) + 1
                continue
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
                    k = lab_key(SLUG, spec.get("key"))
                    attachment = matched.get(id(spec))
                    if attachment is None:
                        lab = None
                        if k and k in key_holder:
                            held = await db.get(Lab, key_holder[k])
                            if await db.scalar(select(CourseLabAttachment.id).where(CourseLabAttachment.lab_id == held.id).limit(1)) is None:
                                lab = held  # a detached lab with this key: attach it again
                            else:
                                print(f"note: key {k!r} belongs to a lab of another course; {spec['title']!r} is added without the key")
                        if lab is None:
                            lab = Lab(instructor_id=owner_id, title=spec["title"])
                            db.add(lab)
                            await db.flush()
                            stats["labs new"] += 1
                        else:
                            stats["labs updated"] += 1
                        attachment = CourseLabAttachment(course_id=course.id, lab_id=lab.id, section_id=section.id, order=order)
                        db.add(attachment)
                    else:
                        lab = attachment.lab
                        attachment.section_id = section.id
                        attachment.order = order
                        stats["labs updated"] += 1
                    lab.title = spec["title"]
                    if k and lab.key is None and k not in key_holder:
                        lab.key = k
                        key_holder[k] = lab.id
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
