"""Completes the Azure Foundation course page (P9-15, owner 13 Dec 2026).

The 42 video lessons came from the video pipeline; this adds everything else a
course page needs, matching Docker: Zero to Pro:

- course-page copy (description, highlights, audience, prerequisites, outcomes,
  SEO) and tools, with the official Azure service icons (Microsoft allows them
  in training material, labelled with the service name) for tools that have no
  icon yet;
- the cover image (data/course_images/azure-foundation.jpg, house style);
- lesson 1 as a free preview;
- one quiz per section, 10 questions each (quizzes.json, built in wm-content);
- guided labs in the learner's own free Azure account (labs.json, built in wm-content).

Safe to re-run: quizzes are matched by title ("<section>: Section Quiz") and
questions by position, labs by their stable key ("azure-foundation.lab-<key>",
P10-02) and then by title within the course (a title match is given the key),
so re-running updates them in place and keeps learner progress.

Labs of this course that are no longer in labs.json are deleted (owner, 15 Dec),
except a lab that has a video (video_url, a pipeline upload or a video track):
that one is only detached from the course, with a warning, and kept.

Two ways in:
- the content library API (P10-11, owner 19 Dec: "safe auto-update"): `update_azure(page, quizzes, labs,
  delete_missing=False, media=False)` with the three files that wm-content's `build-azure` makes. It adds and
  updates only: labs missing from labs.json stay as they are, and the icons and cover are left alone.
- this script, for a by-hand run: reads the same three files from a folder (build them in wm-content with
  `python3 -m tools.curriculum build-azure`, then copy courses/azure-foundation/icons/ next to them), deletes
  missing labs as above, and uploads icons (from <folder>/icons) and the cover (data/course_images).

Usage: python -m app.scripts.update_azure_foundation <folder with page.json, labs.json, quizzes.json>
"""

import asyncio
from collections import Counter
import hashlib
import json
import pathlib

from sqlalchemy import delete, select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, Quiz, Section, SectionLesson, SectionQuiz
from app.models.lab import CourseLabAttachment, Lab, LabResource
from app.models.lab_progress import LabProgress
from app.scripts.import_course_outline import write_questions
from app.services.content_keys import keyed, lab_key, labs_with_video
from app.services.storage import upload_bytes
from app.services.taxonomy import update_mixed_tools

SLUG = "azure-foundation"
DATA = pathlib.Path(__file__).parent / "data"
HERE: pathlib.Path | None = None  # the folder main() was given (labs, quizzes, page and icons/)


PAGE_KEYS = ("description", "highlights", "who_this_is_for", "prerequisites", "learning_outcomes", "seo_title", "seo_description")


def _is_str(v) -> bool:
    return isinstance(v, str) and bool(v.strip())


def check(page, quizzes, labs) -> list[str]:
    """Problems with the three files (empty when they are fine). Never raises, whatever the shape."""
    errs: list[str] = []
    if not isinstance(page, dict):
        return ["page.json must be an object"]
    for k in ("description", "seo_description"):
        if not _is_str(page.get(k)):
            errs.append(f"page.json: {k} must be non-empty text")
    if not _is_str(page.get("seo_title")) or len(page["seo_title"]) > 255:
        errs.append("page.json: seo_title must be text of at most 255 characters")
    for k in ("highlights", "who_this_is_for", "prerequisites", "learning_outcomes"):
        v = page.get(k)
        if not isinstance(v, list) or not v or not all(_is_str(x) for x in v):
            errs.append(f"page.json: {k} must be a non-empty list of text")
    tools = page.get("tools")
    if not isinstance(tools, list) or not tools or not all(_is_str(x) and len(x) <= 100 for x in tools):
        errs.append("page.json: tools must be a non-empty list of names (at most 100 characters each)")
    if not isinstance(quizzes, dict):
        errs.append("quizzes.json must be an object (section title -> questions)")
        quizzes = {}
    for section, qs in quizzes.items():
        if len(section) > 255:
            errs.append(f"quizzes.json: section title too long: {section[:40]!r}...")
        if not isinstance(qs, list) or len(qs) != 10:
            errs.append(f"quizzes.json {section!r}: expected 10 questions")
            continue
        for i, q in enumerate(qs, start=1):
            ok = (isinstance(q, dict) and _is_str(q.get("prompt")) and _is_str(q.get("explanation"))
                  and isinstance(q.get("options"), list) and len(q["options"]) == 4
                  and all(_is_str(o) for o in q["options"]) and len(set(q["options"])) == 4
                  and isinstance(q.get("correct"), int) and not isinstance(q.get("correct"), bool) and 0 <= q["correct"] < 4)
            if not ok:
                errs.append(f"quizzes.json {section!r} question {i}: needs prompt, 4 different options, correct 0-3, explanation")
    if not isinstance(labs, dict):
        errs.append("labs.json must be an object (section title -> labs)")
        labs = {}
    for section, items in labs.items():
        if not isinstance(items, list):
            errs.append(f"labs.json {section!r}: must be a list")
            continue
        for i, lab in enumerate(items, start=1):
            a = lab.get("after_lesson") if isinstance(lab, dict) else None
            ok = (isinstance(lab, dict) and _is_str(lab.get("title")) and len(lab["title"]) <= 255 and _is_str(lab.get("html"))
                  and isinstance(lab.get("minutes"), int) and not isinstance(lab.get("minutes"), bool) and 5 <= lab["minutes"] <= 180
                  and (a is None or (isinstance(a, int) and not isinstance(a, bool) and a >= 1))
                  and (lab.get("key") is None or _is_str(lab.get("key"))))
            if not ok:
                errs.append(f"labs.json {section!r} lab {i}: needs title, html, minutes 5-180, after_lesson >= 1 or none")
    return errs


def load() -> tuple[dict, dict, dict]:
    if HERE is None:
        raise SystemExit("give the folder with page.json, labs.json and quizzes.json")
    page = json.loads((HERE / "page.json").read_text())
    quizzes = json.loads((HERE / "quizzes.json").read_text())
    labs = json.loads((HERE / "labs.json").read_text())
    problems = check(page, quizzes, labs)
    if problems:
        raise SystemExit(f"problems in {HERE}:\n  " + "\n  ".join(problems))
    return page, quizzes, labs


async def _upload(name: str, data: bytes, content_type: str) -> str:
    return await asyncio.to_thread(upload_bytes, name, data, content_type)


class Refused(Exception):
    """Nothing changed: the course is missing, not published or coming soon, or the files don't fit it."""


async def main(folder: str | None = None) -> None:
    global HERE
    if folder is not None:
        HERE = pathlib.Path(folder)
        if not (HERE / "page.json").exists():
            raise SystemExit(f"no page.json in {HERE}")
    page, quizzes, labs = load()
    try:
        await update_azure(page, quizzes, labs)
    except Refused as e:
        raise SystemExit(str(e)) from None


async def update_azure(page: dict, quizzes: dict, labs: dict, *, dry_run: bool = False, delete_missing: bool = True,
                       media: bool = True, library_only: bool = False, log=print) -> dict:
    """Update the course from the three files. delete_missing: labs not in labs.json are deleted (detached if
    they have a video); without it they stay as they are. media: upload tool icons and the cover from
    data/. library_only (the content library API): only a Published or Coming soon course. A dry run rolls
    everything back. Returns {"stats": ...}."""
    from sqlalchemy import text  # noqa: PLC0415

    from app.models.course import CourseStatus  # noqa: PLC0415

    print = log  # noqa: A001 - the messages below go to the caller's log
    async with AsyncSessionLocal() as db:
        await db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:k))"), {"k": f"import_course_outline:{SLUG}"})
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
            raise Refused(f"course {SLUG} not found (nothing changed)")
        if library_only and course.status not in (CourseStatus.PUBLISHED, CourseStatus.COMING_SOON):
            raise Refused(f"{SLUG} is {course.status.value}: the content library only updates Published and Coming soon "
                          "courses (nothing changed)")

        # Course page copy and tools (with icons for tools that have none).
        for key in PAGE_KEYS:
            setattr(course, key, page[key])
        tools = await update_mixed_tools(db, list(course.tools), page["tools"], None)
        if tools is not None:
            course.tools = tools
            for tool in tools:
                svg = (HERE / "icons" / f"{tool.slug}.svg") if HERE is not None else None
                if media and not dry_run and not tool.icon_url and svg is not None and svg.exists():
                    data = svg.read_bytes()
                    tool.icon_url = await _upload(f"tool-icons/{tool.slug}-{hashlib.sha256(data).hexdigest()[:10]}.svg", data, "image/svg+xml")
                    print(f"icon: {tool.name}")

        # Cover image.
        cover = DATA / "course_images" / f"{SLUG}.jpg"
        if media and not dry_run and cover.exists():
            data = cover.read_bytes()
            course.thumbnail_url = await _upload(f"course-images/{SLUG}-{hashlib.sha256(data).hexdigest()[:10]}.jpg", data, "image/jpeg")

        sections = sorted(course.sections, key=lambda s: s.order)
        if not sections or not sections[0].lesson_links:
            raise Refused(f"{SLUG} has no sections or its first section has no lessons (nothing changed)")
        by_title = {s.title: s for s in sections}
        missing = [t for t in [*quizzes, *labs] if t not in by_title]
        if missing:
            raise Refused(f"sections not in the course: {sorted(set(missing))} (nothing changed)")

        # Lesson 1 is a free preview.
        first = min(sections[0].lesson_links, key=lambda link: link.order)
        first.lesson.is_preview = True

        stats = Counter({"quizzes": 0, "questions": 0, "labs new": 0, "labs updated": 0})
        protect = library_only and course.status == CourseStatus.PUBLISHED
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
        gone = [a for a in course.lab_attachments if a not in keep] if delete_missing else []
        if not delete_missing and len(keep) < len(course.lab_attachments):
            print(f"note: {len(course.lab_attachments) - len(keep)} labs of the course are not in labs.json; left as they are")
            stats["labs not in the files, left as they are"] = len(course.lab_attachments) - len(keep)
        with_video = await labs_with_video(db, [a.lab_id for a in gone])
        # P10-22: a lab learners marked done is detached, never deleted (its lab_progress rows would cascade away).
        done_labs = set(
            await db.scalars(select(LabProgress.lab_id).where(LabProgress.lab_id.in_([a.lab_id for a in gone])).distinct())
        ) if gone else set()
        stats["labs deleted"] = 0
        for attachment in gone:
            lab_id, title = attachment.lab_id, attachment.lab.title
            await db.delete(attachment)
            await db.flush()
            if lab_id in with_video:
                print(f"warning: lab {title!r} ({lab_id}) is not in labs.json but has a video: detached from the course, not deleted")
                stats["labs with a video detached (kept)"] = stats.get("labs with a video detached (kept)", 0) + 1
                continue
            if lab_id in done_labs:
                print(f"warning: lab {title!r} ({lab_id}) is not in labs.json but learners marked it done: detached, not deleted")
                stats["labs with learner progress detached (kept)"] = stats.get("labs with learner progress detached (kept)", 0) + 1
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
            # labs of this section that aren't in the files (kept when nothing is deleted) go after the listed ones
            seq += [("kept", a) for a in sorted(course.lab_attachments, key=lambda a: a.order)
                    if a.section_id == section.id and a not in keep and a in course.lab_attachments and a not in gone]
            for kind, item in seq:
                if kind == "lesson":
                    item.order = order
                elif kind == "kept":
                    item.order = order
                    lab_orders.setdefault(section.id, []).append(order)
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
                    if not library_only:  # which labs are free stays an admin choice through the API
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
            await write_questions(db, quiz, qs, protect=protect, log=print, stats=stats)
            stats["quizzes"] += 1

        if dry_run:
            await db.rollback()
        else:
            await db.commit()
        print(f"{SLUG}: page copy, {len(page['tools'])} tools, preview lesson; " + ", ".join(f"{v} {k}" for k, v in stats.items()))
    return {"stats": {k: int(v) for k, v in stats.items() if v}}


if __name__ == "__main__":
    import sys

    if len(sys.argv) != 2:
        raise SystemExit(__doc__.split("Usage: ")[1].strip())
    asyncio.run(main(sys.argv[1]))
