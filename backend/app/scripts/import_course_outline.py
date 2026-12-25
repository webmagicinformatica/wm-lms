"""Imports a generated course outline bundle as a "Coming soon" course (P9-21).

The bundle is built in the private content library, wm-content (`python3 -m tools.curriculum build-bundle <slug>`),
and normally posted to the content library API (app/api/routes/content_library.py) by its import workflow; the
command line takes a bundle file (`--bundle=PATH`). It holds the course-page copy
and every section with its lessons (notes as HTML, or an outline summary until the notes are written), the
section quiz (10 questions, once written) and the labs (full guide, or the outline steps until written).

What it does:
- Creates the course, or updates it, with status COMING_SOON. A PUBLISHED course keeps its status, and its
  structure is never replaced.
- Sections are matched by title, quizzes by "<section>: Section Quiz" and their questions by position, so
  re-running updates everything in place and keeps ids (and so learner progress). Order: lessons, each lab
  right after the lesson it practises (`after_lesson`), then the quiz.
- Lessons and labs are matched by their stable `key` first (P10-02; a lesson's bundle key such as
  "core-git.01", a lab's "<slug>.lab-<key>"), anywhere in this course (a lesson whose key moved to another
  section moves with its link, keeping its id), or an unlinked row with that key. Otherwise by title as
  before (lessons by section + title, labs by title in the course), and a title match is given the key.
- One lesson, many courses (P10-12, owner 19 Dec): a lesson key held by a lesson of another course is shared:
  that lesson is linked here too (one row, one video, one Hindi track, one fix). A keyless copy this course
  got before sharing existed (matched by section and title) is merged into it first (`merge_copies`). Lab keys
  are per course (`<slug>.lab-...`), so a lab key held by another course's lab still gets its own lab.
- A keyed lesson is the same library lesson in every bundle, so any course's bundle may update it. Lessons
  linked from another course by `reuse_from`, and keyless lessons another course also uses, are never edited.
- A lesson that already has a video keeps its video, type and length; only its notes are updated (and only
  when the bundle has real notes for it). A lesson marked "recorded" in the bundle (reused from a published
  course) is linked to that course's existing lesson, not copied.
- A quiz is only created once the bundle has its 10 questions.
- Prints the lesson key -> lesson id mapping (the content library API returns it too: `GET .../courses/<slug>/ids`).

--replace (for coming-soon courses with old imported content): first writes a full JSON backup of the
course's current structure to Blob (course-backups/...: every column of the course, sections, lessons with
their resources and video tracks, quizzes with questions and resources, labs with resources), then removes
the sections, lessons, quizzes and labs that are not in the bundle, all in one transaction (a failed backup
aborts with nothing changed). It locks those rows and refuses, changing nothing, when any learner record
points at something it would remove (lesson progress, bookmarks, notes, ratings, community posts, quiz
attempts, achievements, reference documents, video pipeline rows with an upload or video, video tracks; a bare
render claim doesn't block and is removed with its lesson). Lessons, quizzes or labs
that are also used by another course are only unlinked from this one. A lesson or lab that has a video
(video_url, a pipeline upload or a video track) is never deleted: it is only unlinked, with a warning (run
--dry-run first to see them).

--rebuild-published (with --replace; owner, 24 Dec 2026, OC3: rebuilding the old YouTube courses in place): the
replace also runs on a PUBLISHED course, and lessons and labs whose only video is a YouTube link (no Blob upload,
nothing attached by the pipeline, no other-language track) are deleted like any other old row, after the backup,
which keeps their links and pipeline rows (with the YouTube ids). Their pipeline rows (claims that kept the YouTube
id) go with them. The course's status, price and enrolments are untouched. Without the flag every guard above is
unchanged.

--dry-run does everything in a transaction and rolls it back, printing what would change.

Usage: python -m app.scripts.import_course_outline <slug> --bundle=PATH [--replace [--clear-progress] [--rebuild-published]] [--dry-run]

--clear-progress (with --replace; owner decisions 14 Dec 2026, 23 Dec for bookmarks (CB30) and quiz attempts
(CB27), and 24 Dec for community posts (CB39)): learner *lesson progress*, *lesson bookmarks* and *community posts*
on removed lessons, and *quiz attempts* on removed quizzes, no longer block the replace; those rows are saved in the
backup and deleted (rows on a lesson, or attempts on a quiz, that is also linked from another course stay, like the
lesson or quiz). A community post goes with its replies, upvotes, reports and tag links, all in the backup. Every
other learner record (notes, ratings, achievements, video tracks...) still refuses the run.
"""

from __future__ import annotations

import asyncio
import datetime as dt
import json
import pathlib
import secrets
import sys
from collections import Counter

from sqlalchemy import delete, func, inspect, select, text, update
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.achievement import Achievement
from app.models.community import CommunityPost, CommunityReport, CommunityUpvote
from app.models.course import (
    Course,
    CourseStatus,
    Lesson,
    LessonResource,
    LessonType,
    LessonVideoTrack,
    Quiz,
    QuizQuestion,
    QuizQuestionType,
    QuizResource,
    Section,
    SectionLesson,
    SectionQuiz,
)
from app.models.course_studio import CourseGenItem, VideoPipelineLesson
from app.models.lab import CourseLabAttachment, Lab, LabResource, VideoPipelineLab
from app.models.lab_progress import LabProgress
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_note import LessonNote
from app.models.lesson_progress import LessonProgress
from app.models.lesson_rating import LessonRating
from app.models.quiz_attempt import QuizAttempt
from app.models.reference_document import CourseReferenceDocAttachment
from app.models.taxonomy import community_post_tags
from app.models.user import Role, User
from app.services.content_keys import (
    clean_key,
    keyed,
    lab_key,
    labs_with_video,
    lessons_with_video,
    youtube_only_labs,
    youtube_only_lessons,
)
from app.services.free_previews import ensure_free_previews_for, shared_with
from app.services.storage import upload_bytes
from app.services.taxonomy import update_mixed_tools

PAGE_KEYS = ("description", "highlights", "who_this_is_for", "prerequisites", "learning_outcomes", "seo_title", "seo_description")


class BundleError(ValueError):
    pass


class ImportRefused(Exception):
    """The import refused to run and changed nothing (a published course with --replace, learner records on
    what --replace would remove, no admin to own a new course, or, from the content library API, a course that
    isn't new or Coming soon). main() turns it into the command line's exit message; the API answers 409."""


def load_bundle(slug: str, path: pathlib.Path) -> dict:
    """A bundle file (wm-content: `python3 -m tools.curriculum build-bundle <slug>`)."""
    if not path.exists():
        raise BundleError(f"no bundle at {path}")
    bundle = json.loads(path.read_text(encoding="utf-8"))
    problems = check_bundle(bundle, slug)
    if problems:
        raise BundleError("bundle problems:\n  " + "\n  ".join(problems))
    return bundle


def _is_str_list(v) -> bool:
    return isinstance(v, list) and all(isinstance(x, str) for x in v)


def _shape_problems(b) -> list[str]:
    """Types the rest of the importer relies on, so a malformed bundle is a clear 422, never a crash midway."""
    if not isinstance(b, dict):
        return ["the bundle must be a JSON object"]
    errs: list[str] = []
    if not isinstance(b.get("title"), str):
        errs.append("title must be text")
    page = b.get("page")
    if page is not None:
        if not isinstance(page, dict):
            errs.append("page must be an object")
        else:
            for k in PAGE_KEYS:
                v = page.get(k)
                if v is not None and not isinstance(v, str) and not _is_str_list(v):
                    errs.append(f"page.{k} must be text or a list of text")
            if page.get("tools") is not None and not isinstance(page["tools"], list):
                errs.append("page.tools must be a list")
    sections = b.get("sections")
    if not isinstance(sections, list):
        return errs
    for si, s in enumerate(sections, start=1):
        if not isinstance(s, dict):
            errs.append(f"section {si} must be an object")
            continue
        if not isinstance(s.get("title"), str):
            errs.append(f"section {si}: title must be text")
        for kind in ("lessons", "labs"):
            items = s.get(kind, [])
            if not isinstance(items, list):
                errs.append(f"section {si}: {kind} must be a list")
                continue
            for i, item in enumerate(items, start=1):
                if not isinstance(item, dict):
                    errs.append(f"section {si} {kind} {i} must be an object")
                    continue
                for field in ("title", "html"):
                    if not isinstance(item.get(field, ""), str):
                        errs.append(f"section {si} {kind} {i}: {field} must be text")
                if item.get("key") is not None and not isinstance(item["key"], str):
                    errs.append(f"section {si} {kind} {i}: key must be text")
                if item.get("reuse_from") is not None and not isinstance(item["reuse_from"], dict):
                    errs.append(f"section {si} {kind} {i}: reuse_from must be an object")
        q = s.get("quiz")
        if q is None:
            continue
        if not isinstance(q, dict) or not isinstance(q.get("questions", []), list):
            errs.append(f"section {si}: quiz must be an object with a list of questions")
            continue
        for qi, x in enumerate(q.get("questions", []), start=1):
            if not isinstance(x, dict) or not isinstance(x.get("prompt"), str) or not isinstance(x.get("explanation", ""), str) \
                    or not _is_str_list(x.get("options")) or not isinstance(x.get("correct"), int) or isinstance(x.get("correct"), bool):
                errs.append(f"section {si} question {qi}: needs prompt and explanation (text), options (list of text), correct (number)")
    return errs


def check_bundle(b: dict, slug: str) -> list[str]:
    shape = _shape_problems(b)
    if shape:
        return shape
    errs: list[str] = []
    if b.get("version") != 1:
        errs.append("version must be 1")
    if b.get("slug") != slug:
        errs.append(f"slug is {b.get('slug')!r}, expected {slug!r}")
    if not str(b.get("title", "")).strip() or len(b["title"]) > 255:
        errs.append("title missing or longer than 255 characters")
    sections = b.get("sections")
    if not isinstance(sections, list) or not sections:
        return errs + ["no sections"]
    seen_sections: set[str] = set()
    lab_titles: set[str] = set()
    lesson_keys: set[str] = set()
    lab_keys: set[str] = set()
    for si, s in enumerate(sections, start=1):
        t = str(s.get("title", "")).strip()
        if not t or len(t) > 255:
            errs.append(f"section {si}: title missing or too long")
        if t in seen_sections:
            errs.append(f"section {si}: duplicate title {t!r}")
        seen_sections.add(t)
        seen: set[str] = set()
        if not s.get("lessons"):
            errs.append(f"section {si}: no lessons")
        for li, l in enumerate(s.get("lessons", []), start=1):
            lt = str(l.get("title", "")).strip()
            if not lt or len(lt) > 255:
                errs.append(f"section {si} lesson {li}: title missing or too long")
            if lt in seen:
                errs.append(f"section {si} lesson {li}: duplicate title {lt!r}")
            seen.add(lt)
            if l.get("key") is not None:
                k = clean_key(l["key"])
                if k is None:
                    errs.append(f"section {si} lesson {li}: key is empty or longer than 128 characters")
                elif k in lesson_keys:
                    errs.append(f"section {si} lesson {li}: duplicate key {k!r}")
                lesson_keys.add(k)
            if not isinstance(l.get("minutes"), int) or not 1 <= l["minutes"] <= 60:
                errs.append(f"section {si} lesson {li}: minutes must be 1 to 60")
            if not str(l.get("html", "")).strip():
                errs.append(f"section {si} lesson {li}: html is empty")
            rf = l.get("reuse_from")
            if rf is not None and not (rf.get("course") and rf.get("title")):
                errs.append(f"section {si} lesson {li}: reuse_from needs course and title")
        q = s.get("quiz")
        if q is not None:
            qs = q.get("questions") or []
            if len(qs) != 10:
                errs.append(f"section {si}: the quiz must have 10 questions")
            for qi, x in enumerate(qs, start=1):
                opts = x.get("options") or []
                if len(opts) != 4 or len({o.strip() for o in opts}) != 4:
                    errs.append(f"section {si} quiz question {qi}: needs 4 different options")
                if not isinstance(x.get("correct"), int) or not 0 <= x["correct"] < 4:
                    errs.append(f"section {si} quiz question {qi}: correct must be 0 to 3")
                if not str(x.get("prompt", "")).strip() or not str(x.get("explanation", "")).strip():
                    errs.append(f"section {si} quiz question {qi}: prompt and explanation are required")
        for ki, lab in enumerate(s.get("labs", []), start=1):
            lt = str(lab.get("title", "")).strip()
            if not lt or len(lt) > 255 or not str(lab.get("html", "")).strip():
                errs.append(f"section {si} lab {ki}: title and html are required")
            if lt in lab_titles:
                errs.append(f"section {si} lab {ki}: lab titles must be unique in the course")
            lab_titles.add(lt)
            if lab.get("key") is not None:
                k = lab_key(slug, lab["key"])
                if k is None:
                    errs.append(f"section {si} lab {ki}: key is empty or too long")
                elif k in lab_keys:
                    errs.append(f"section {si} lab {ki}: duplicate key {k!r}")
                lab_keys.add(k)
            if not isinstance(lab.get("minutes"), int) or not 5 <= lab["minutes"] <= 180:
                errs.append(f"section {si} lab {ki}: minutes must be 5 to 180")
    return errs


def has_video(lesson: Lesson) -> bool:
    """The quick check on the row itself; _keeps_video below adds pipeline uploads and other-language tracks."""
    return bool(lesson.video_url) or lesson.type == LessonType.VIDEO


async def _keeps_video(db, lesson: Lesson) -> bool:
    # Same rule as the delete guards (app/services/content_keys.py): a Hindi track or a pipeline upload counts too,
    # so a re-import never turns such a lesson back into a text lesson.
    return has_video(lesson) or lesson.id in await lessons_with_video(db, [lesson.id])


def quiz_title(section_title: str) -> str:
    return f"{section_title}: Section Quiz"[:255]


async def _load_course(db, slug: str) -> Course | None:
    return await db.scalar(
        select(Course)
        .where(Course.slug == slug)
        .options(
            selectinload(Course.tools),
            selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson),
            selectinload(Course.sections).selectinload(Section.quiz_links).selectinload(SectionQuiz.quiz).selectinload(Quiz.questions),
            selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
        )
        .execution_options(populate_existing=True)
    )


# ---------------------------------------------------------------------------------------------
# --replace: what goes, who still needs it, and the backup
# ---------------------------------------------------------------------------------------------


def _bundle_keys(bundle: dict) -> tuple[set[str], set[str]]:
    """Every lesson key and lab key (global form) in the bundle."""
    lessons = {k for s in bundle["sections"] for lesson in s["lessons"] if (k := clean_key(lesson.get("key")))}
    labs = {k for s in bundle["sections"] for lab in s.get("labs", []) if (k := lab_key(bundle["slug"], lab.get("key")))}
    return lessons, labs


def removal_plan(course: Course, bundle: dict) -> dict:
    """What --replace would remove: sections not in the bundle (with everything in them), and in kept sections
    the lessons, quizzes and labs that are not in the bundle. A lesson or lab whose key is in the bundle is
    kept wherever it sits: if its section goes, only its link goes with it, and the import links it again."""
    keep_sections = {s["title"]: s for s in bundle["sections"]}
    keep_labs = {lab["title"] for s in bundle["sections"] for lab in s.get("labs", [])}
    lesson_keys, lab_keys = _bundle_keys(bundle)
    plan = {"sections": [], "lesson_links": [], "quiz_links": [], "lab_attachments": []}
    for section in course.sections:
        spec = keep_sections.get(section.title)
        if spec is None:
            plan["sections"].append(section)
            plan["lesson_links"] += [link for link in section.lesson_links if link.lesson.key not in lesson_keys]
            plan["quiz_links"] += list(section.quiz_links)
            continue
        titles = {l["title"] for l in spec["lessons"]}
        plan["lesson_links"] += [link for link in section.lesson_links
                                 if link.lesson.title not in titles and link.lesson.key not in lesson_keys]
        qt = (spec.get("quiz") or {}).get("title") or quiz_title(spec["title"])
        plan["quiz_links"] += [link for link in section.quiz_links if link.quiz.title != qt]
    plan["lab_attachments"] = [a for a in course.lab_attachments if a.lab.title not in keep_labs and a.lab.key not in lab_keys]
    return plan


async def learner_refs(db, lesson_ids: list, quiz_ids: list, section_ids: list, lab_ids: list | None = None,
                       youtube_lessons: set | None = None) -> Counter:
    """Learner (and other) records that point at things --replace would delete (P10-22: labs marked done too)."""
    found: Counter = Counter()
    checks = [
        ("lesson progress", LessonProgress, LessonProgress.lesson_id, lesson_ids),
        ("lesson bookmarks", LessonBookmark, LessonBookmark.lesson_id, lesson_ids),
        ("lesson notes", LessonNote, LessonNote.lesson_id, lesson_ids),
        ("lesson ratings", LessonRating, LessonRating.lesson_id, lesson_ids),
        ("community posts", CommunityPost, CommunityPost.lesson_id, lesson_ids),
        # a bare claim (no upload, no YouTube id, nothing attached) is not learner data and holds no video: it
        # doesn't block, and it goes with the lesson (ON DELETE CASCADE) (CB30, 23 Dec)
        ("video pipeline rows", VideoPipelineLesson, VideoPipelineLesson.lesson_id, lesson_ids),
        ("lesson video tracks", LessonVideoTrack, LessonVideoTrack.lesson_id, lesson_ids),
        ("quiz attempts", QuizAttempt, QuizAttempt.quiz_id, quiz_ids),
        ("lab progress", LabProgress, LabProgress.lab_id, lab_ids or []),
        ("achievements", Achievement, Achievement.quiz_id, quiz_ids),
        ("reference document attachments", CourseReferenceDocAttachment, CourseReferenceDocAttachment.section_id, section_ids),
    ]
    claim_only = (VideoPipelineLesson.upload_id.is_(None) & VideoPipelineLesson.youtube_id.is_(None)
                  & VideoPipelineLesson.attached_at.is_(None))
    for name, model, col, ids in checks:
        if ids:
            q = select(func.count()).select_from(model).where(col.in_(ids))
            if model is VideoPipelineLesson:
                q = q.where(~claim_only)
                if youtube_lessons:  # --rebuild-published: a claim that only keeps the YouTube id goes with its lesson
                    q = q.where(VideoPipelineLesson.lesson_id.notin_(list(youtube_lessons)))
            n = await db.scalar(q)
            if n:
                found[name] = n
    return found


def _row(obj) -> dict:
    """Every column of a row, JSON-ready (ids, enums and dates as strings)."""
    out = {}
    for attr in inspect(obj).mapper.column_attrs:
        v = getattr(obj, attr.key)
        if hasattr(v, "value") and not isinstance(v, (int, float, str, bool)):
            v = v.value  # enums
        elif v is not None and not isinstance(v, (int, float, str, bool, list, dict)):
            v = str(v)  # uuid, datetime, Decimal
        out[attr.key] = v
    return out


async def snapshot(db, course: Course) -> dict:
    """The course's whole structure as JSON (for the backup before --replace): every column of the course, its
    sections, lessons (with resources and video tracks), quizzes (with questions and resources) and labs (with
    resources), so anything --replace removes can be rebuilt from it."""
    lesson_ids = [link.lesson_id for s in course.sections for link in s.lesson_links]
    quiz_ids = [link.quiz_id for s in course.sections for link in s.quiz_links]
    lab_ids = [a.lab_id for a in course.lab_attachments]

    async def by(model, col, ids) -> dict:
        grouped: dict = {}
        if ids:
            for r in (await db.scalars(select(model).where(col.in_(ids)))).all():
                grouped.setdefault(getattr(r, col.key), []).append(_row(r))
        return grouped

    lesson_res = await by(LessonResource, LessonResource.lesson_id, lesson_ids)
    tracks = await by(LessonVideoTrack, LessonVideoTrack.lesson_id, lesson_ids)
    quiz_res = await by(QuizResource, QuizResource.quiz_id, quiz_ids)
    lab_res = await by(LabResource, LabResource.lab_id, lab_ids)

    return {
        "course": _row(course),
        "sections": [
            {
                **_row(s),
                "lessons": [
                    {"order": link.order, "link_id": str(link.id), **_row(link.lesson),
                     "resources": lesson_res.get(link.lesson_id, []), "video_tracks": tracks.get(link.lesson_id, [])}
                    for link in sorted(s.lesson_links, key=lambda x: x.order)
                ],
                "quizzes": [
                    {"order": link.order, "link_id": str(link.id), **_row(link.quiz),
                     "questions": [_row(q) for q in sorted(link.quiz.questions, key=lambda x: x.order)],
                     "resources": quiz_res.get(link.quiz_id, [])}
                    for link in sorted(s.quiz_links, key=lambda x: x.order)
                ],
            }
            for s in sorted(course.sections, key=lambda x: x.order)
        ],
        "labs": [
            {"attachment": _row(a), **_row(a.lab), "resources": lab_res.get(a.lab_id, [])}
            for a in course.lab_attachments
        ],
        "taken": dt.datetime.now(dt.UTC).isoformat(),
    }


async def _post_tree(db, lesson_ids: list) -> list:
    """Ids of the community posts on these lessons and every reply below them (replies may carry no lesson id)."""
    ids = set(await db.scalars(select(CommunityPost.id).where(CommunityPost.lesson_id.in_(lesson_ids)))) if lesson_ids else set()
    frontier = set(ids)
    while frontier:
        found = set(await db.scalars(select(CommunityPost.id).where(CommunityPost.parent_id.in_(frontier)))) - ids
        ids |= found
        frontier = found
    return sorted(ids, key=str)


async def backup(db, course: Course, progress_lesson_ids: list | None = None,
                 attempt_quiz_ids: list | None = None, post_ids: list | None = None,
                 youtube_lessons: set | None = None, youtube_labs: set | None = None) -> str:
    snap = await snapshot(db, course)
    if youtube_lessons or youtube_labs:
        # --rebuild-published: the YouTube-only lessons and labs about to be deleted, with their links (also in the
        # lesson and lab rows above) and their pipeline rows (the YouTube ids claim_youtube_lessons kept)
        yl = list(youtube_lessons or [])
        yb = list(youtube_labs or [])
        snap["youtube_lessons"] = [
            {"id": str(i), "title": t, "video_url": u}
            for i, t, u in (await db.execute(select(Lesson.id, Lesson.title, Lesson.video_url).where(Lesson.id.in_(yl)))).all()
        ] if yl else []
        snap["youtube_labs"] = [
            {"id": str(i), "title": t, "video_url": u}
            for i, t, u in (await db.execute(select(Lab.id, Lab.title, Lab.video_url).where(Lab.id.in_(yb)))).all()
        ] if yb else []
        snap["video_pipeline_lessons"] = [_row(r) for r in (await db.scalars(
            select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id.in_(yl)))).all()] if yl else []
    # the pipeline rows of every lab on the course: a lab whose walkthrough came off the site (P8-40) keeps its
    # YouTube id only there, and the row goes with the lab if --replace deletes it
    lab_ids = {a.lab_id for a in course.lab_attachments} | set(youtube_labs or ())
    snap["video_pipeline_labs"] = [_row(r) for r in (await db.scalars(
        select(VideoPipelineLab).where(VideoPipelineLab.lab_id.in_(lab_ids)))).all()] if lab_ids else []
    if post_ids:
        # --clear-progress: community posts on removed lessons (with their replies) and what hangs off them
        snap["community_posts"] = [_row(r) for r in (await db.scalars(
            select(CommunityPost).where(CommunityPost.id.in_(post_ids)))).all()]
        snap["community_upvotes"] = [_row(r) for r in (await db.scalars(
            select(CommunityUpvote).where(CommunityUpvote.post_id.in_(post_ids)))).all()]
        snap["community_reports"] = [_row(r) for r in (await db.scalars(
            select(CommunityReport).where(CommunityReport.post_id.in_(post_ids)))).all()]
        snap["community_post_tags"] = [
            {"community_post_id": str(p), "tag_id": str(t)} for p, t in (await db.execute(
                select(community_post_tags.c.community_post_id, community_post_tags.c.tag_id)
                .where(community_post_tags.c.community_post_id.in_(post_ids)))).all()]
    if progress_lesson_ids:
        # --clear-progress: the learner progress and bookmark rows that are about to be deleted, so they can be restored
        rows = (await db.scalars(select(LessonProgress).where(LessonProgress.lesson_id.in_(progress_lesson_ids)))).all()
        snap["lesson_progress"] = [_row(r) for r in rows]
        marks = (await db.scalars(select(LessonBookmark).where(LessonBookmark.lesson_id.in_(progress_lesson_ids)))).all()
        snap["lesson_bookmarks"] = [_row(r) for r in marks]
    if attempt_quiz_ids:
        # --clear-progress: the quiz attempts that are about to be deleted, so they can be restored
        rows = (await db.scalars(select(QuizAttempt).where(QuizAttempt.quiz_id.in_(attempt_quiz_ids)))).all()
        snap["quiz_attempts"] = [_row(r) for r in rows]
    data = json.dumps(snap, ensure_ascii=False, indent=1).encode("utf-8")
    stamp = dt.datetime.now(dt.UTC).strftime("%Y%m%dT%H%M%SZ")
    name = f"course-backups/{course.slug}-{stamp}-{secrets.token_hex(6)}.json"
    await asyncio.to_thread(upload_bytes, name, data, "application/json")
    return name


async def _lock(db, lesson_ids: list, quiz_ids: list, section_ids: list) -> None:
    """Row locks on everything --replace would remove, taken before the learner check: a learner record
    created meanwhile (progress, a note...) waits for this transaction and then fails on its foreign key,
    instead of slipping in after the check and being deleted with the lesson (notes and video tracks
    cascade)."""
    for model, ids in ((Lesson, lesson_ids), (Quiz, quiz_ids), (Section, section_ids)):
        if ids:
            await db.execute(select(model.id).where(model.id.in_(ids)).with_for_update())


async def _used_elsewhere(db, model, col, ids: list, keep_ids: set) -> set:
    """Ids (lesson or lab) that are linked from rows other than `keep_ids` (i.e. another course or section)."""
    if not ids:
        return set()
    rows = await db.execute(select(col, model.id).where(col.in_(ids)))
    return {ref for ref, row_id in rows.all() if row_id not in keep_ids}


async def apply_removals(db, plan: dict, log=print, youtube_lessons: set | None = None,
                        youtube_labs: set | None = None) -> Counter:
    """Removes what the plan lists. Lessons and labs that have a video are never deleted, only unlinked, except
    the YouTube-only ones --rebuild-published passes in (already in the backup)."""
    removed: Counter = Counter()
    link_ids = {link.id for link in plan["lesson_links"]}
    lesson_ids = list({link.lesson_id for link in plan["lesson_links"]})
    shared_lessons = await _used_elsewhere(db, SectionLesson, SectionLesson.lesson_id, lesson_ids, link_ids)
    video_lessons = await lessons_with_video(db, lesson_ids) - set(youtube_lessons or ())
    for link in plan["lesson_links"]:
        await db.delete(link)
        removed["lesson links"] += 1
    await db.flush()
    for lid in lesson_ids:
        if lid in shared_lessons:
            continue
        if lid in video_lessons:
            log(f"warning: lesson {lid} has a video, so it is only unlinked from the course, not deleted")
            removed["lessons with a video unlinked (kept)"] += 1
            continue
        lesson = await db.get(Lesson, lid, options=(selectinload(Lesson.section_links), selectinload(Lesson.resources)))
        if lesson is not None:
            await db.delete(lesson)
            removed["lessons"] += 1
            if lid in (youtube_lessons or ()):
                removed["YouTube-only lessons (in the backup)"] += 1

    qlink_ids = {link.id for link in plan["quiz_links"]}
    quiz_ids = list({link.quiz_id for link in plan["quiz_links"]})
    shared_quizzes = await _used_elsewhere(db, SectionQuiz, SectionQuiz.quiz_id, quiz_ids, qlink_ids)
    for link in plan["quiz_links"]:
        await db.delete(link)
    await db.flush()
    for qid in quiz_ids:
        if qid in shared_quizzes:
            continue
        quiz = await db.get(Quiz, qid, options=(selectinload(Quiz.questions), selectinload(Quiz.section_links), selectinload(Quiz.resources)))
        if quiz is not None:
            await db.delete(quiz)
            removed["quizzes"] += 1

    att_ids = {a.id for a in plan["lab_attachments"]}
    lab_ids = list({a.lab_id for a in plan["lab_attachments"]})
    shared_labs = await _used_elsewhere(db, CourseLabAttachment, CourseLabAttachment.lab_id, lab_ids, att_ids)
    video_labs = await labs_with_video(db, lab_ids) - set(youtube_labs or ())
    for a in plan["lab_attachments"]:
        await db.delete(a)
        removed["lab attachments"] += 1
    await db.flush()
    for lab_id in lab_ids:
        if lab_id in shared_labs:
            continue
        if lab_id in video_labs:
            log(f"warning: lab {lab_id} has a video, so it is only unlinked from the course, not deleted")
            removed["labs with a video unlinked (kept)"] += 1
            continue
        lab = await db.get(Lab, lab_id, options=(selectinload(Lab.course_links), selectinload(Lab.resources)))
        if lab is not None:
            await db.delete(lab)
            removed["labs"] += 1
            if lab_id in (youtube_labs or ()):
                removed["YouTube-only labs (in the backup)"] += 1

    # labs the bundle keeps but that sit in a section that goes: detach from the section first (the import
    # puts them back in the right one)
    gone = {s.id for s in plan["sections"]}
    for a in await db.scalars(select(CourseLabAttachment).where(CourseLabAttachment.section_id.in_(gone))) if gone else []:
        a.section_id = None
    await db.flush()
    for s in plan["sections"]:
        # reload so the cascade sees the links as they are now (the old ones were deleted above)
        s = await db.get(Section, s.id, options=(selectinload(Section.lesson_links), selectinload(Section.quiz_links)), populate_existing=True)
        await db.delete(s)
        removed["sections"] += 1
    await db.flush()
    return removed


# ---------------------------------------------------------------------------------------------
# Import
# ---------------------------------------------------------------------------------------------


async def _owner_id(db, course: Course | None):
    if course is not None:
        return course.instructor_id
    ref = await db.scalar(select(Course).where(Course.slug == "ai-for-beginners"))
    if ref is not None:
        return ref.instructor_id
    owner = await db.scalar(select(User.id).where(User.role == Role.ADMIN).limit(1))
    if owner is None:
        raise ImportRefused("no admin user found to own the course; run the seed first")
    return owner


async def _find_recorded(db, rf: dict) -> Lesson | None:
    return await db.scalar(
        select(Lesson)
        .join(SectionLesson, SectionLesson.lesson_id == Lesson.id)
        .join(Section, Section.id == SectionLesson.section_id)
        .join(Course, Course.id == Section.course_id)
        .where(Course.slug == rf["course"], Lesson.title == rf["title"])
        .limit(1)
    )


def _section_slots(spec: dict) -> dict[tuple[str, int], int]:
    """Order numbers for a section's lessons and labs: each lab right after the lesson it practises
    (`after_lesson`, 1-based); a lab without one (older bundles) goes after the last lesson."""
    n = len(spec["lessons"])
    labs = spec.get("labs", [])
    after = []
    for lab in labs:
        a = lab.get("after_lesson")
        after.append(a if isinstance(a, int) and not isinstance(a, bool) and 1 <= a <= n else n)
    seq: list[tuple[str, int]] = [("lab", j) for j, a in enumerate(after) if a == 0]
    for i in range(n):
        seq.append(("lesson", i))
        seq += [("lab", j) for j, a in enumerate(after) if a == i + 1]
    return {k: pos for pos, k in enumerate(seq)}


async def write_questions(db, quiz, questions: list[dict], *, protect: bool, log, stats: Counter) -> None:
    """Questions are matched by position. protect (a Published course through the content library, owner 19 Dec
    "safe auto-update"): a quiz learners have attempted keeps its questions unless only the explanations change,
    since a changed question would regrade a learner who loaded it before; surplus questions are never removed."""
    old = sorted((await db.scalars(select(QuizQuestion).where(QuizQuestion.quiz_id == quiz.id))).all(), key=lambda q: q.order)
    attempted = bool(await db.scalar(select(func.count()).select_from(QuizAttempt).where(QuizAttempt.quiz_id == quiz.id)))
    if protect and attempted:
        same = len(old) == len(questions) and all(
            row.prompt == q["prompt"] and (row.data or {}).get("options") == q["options"]
            and (row.data or {}).get("correct_index") == q["correct"]
            for row, q in zip(old, questions)
        )
        if not same:
            log(f"warning: quiz {quiz.title!r} has learner attempts: its questions are left as they are (change them by hand)")
            stats["quizzes with attempts left as they are"] += 1
            return
    for q_order, q in enumerate(questions):
        row = old[q_order] if q_order < len(old) else QuizQuestion(quiz_id=quiz.id)
        row.type = QuizQuestionType.MCQ
        row.prompt = q["prompt"]
        row.data = {"options": q["options"], "correct_index": q["correct"]}
        row.explanation = q["explanation"]
        row.order = q_order
        if q_order >= len(old):
            db.add(row)
        stats["questions"] += 1
    extra = old[len(questions):]
    if extra:
        # an older quiz of the same title had more questions: drop the rest unless learners answered it
        if attempted or protect:
            log(f"warning: quiz {quiz.title!r} keeps {len(extra)} older extra questions")
        else:
            for row in extra:
                await db.delete(row)
            stats["old extra questions removed"] += len(extra)


async def _in_published_course(db, lesson_id) -> bool:
    return bool(await db.scalar(
        select(SectionLesson.id).join(Section, Section.id == SectionLesson.section_id)
        .join(Course, Course.id == Section.course_id)
        .where(SectionLesson.lesson_id == lesson_id, Course.status == CourseStatus.PUBLISHED).limit(1)
    ))


async def _move_links(db, loser_id, winner_id) -> None:
    """Every section link of `loser_id` now points at `winner_id` (a section that already links the winner just
    loses its link to the loser); the loser's resources move with them."""
    have = set((await db.scalars(select(SectionLesson.section_id).where(SectionLesson.lesson_id == winner_id))).all())
    for link_id, section_id in (await db.execute(
            select(SectionLesson.id, SectionLesson.section_id).where(SectionLesson.lesson_id == loser_id))).all():
        if section_id in have:
            await db.execute(delete(SectionLesson).where(SectionLesson.id == link_id))
        else:
            await db.execute(update(SectionLesson).where(SectionLesson.id == link_id).values(lesson_id=winner_id))
            have.add(section_id)
    await db.execute(update(LessonResource).where(LessonResource.lesson_id == loser_id).values(lesson_id=winner_id))
    await db.execute(update(CourseGenItem).where(CourseGenItem.lesson_id == loser_id).values(lesson_id=winner_id))


async def merge_copies(db, course: Course, bundle: dict, *, protect: bool, library_only: bool, log, stats: Counter) -> bool:
    """P10-12, one lesson, many courses: before sharing existed, a bundle lesson whose key another course's lesson
    held got a keyless copy here. Each such copy (same section and title, no key) is merged with the keyed lesson:
    - the kept row is the one with a video (the keyed one when neither has); if only the copy has a video, the
      copy takes the key and every link to the keyed row moves to it;
    - both have a video: both are kept, with a warning;
    - the row that goes must have no learner records (progress, bookmarks, notes, ratings, community posts, video
      pipeline rows, tracks); otherwise nothing is merged, with a note;
    - a copy another course also links (e.g. by reuse_from), or a pair that differs in free preview, is left as
      it is, with a note;
    - protect (this course is Published, through the content library; owner 19 Dec "safe auto-update"): the copy
      is relinked only when it has no learner records and no video, and is never deleted;
    - through the content library a row that a Published course links is only unlinked, never deleted.
    Rows are changed with plain SQL; returns True when anything changed (the caller reloads the course)."""
    keyed_here = {link.lesson.key for s in course.sections for link in s.lesson_links if link.lesson.key}
    sections = {s.title: s for s in course.sections}
    wanted: list = []  # (key, copy lesson)
    for spec in bundle["sections"]:
        section = sections.get(spec["title"])
        if section is None:
            continue
        copies: dict = {}
        for link in section.lesson_links:
            if link.lesson.key is None:
                copies.setdefault(link.lesson.title, link.lesson)
        for lspec in spec["lessons"]:
            key = clean_key(lspec.get("key"))
            if key and not lspec.get("reuse_from") and key not in keyed_here and lspec["title"] in copies:
                wanted.append((key, copies[lspec["title"]]))
    if not wanted:
        return False
    holders = await keyed(db, Lesson, [k for k, _ in wanted])
    changed = False
    done: set = set()
    for key, copy in wanted:
        held_id = holders.get(key)
        if held_id is None or held_id == copy.id or copy.id in done:
            continue  # nobody holds the key: the import gives it to this lesson as before
        done.add(copy.id)
        # row locks before the checks (as --replace does): a note or track added meanwhile waits for this
        # transaction, then fails on its foreign key, instead of being deleted with the row by the cascade
        await db.execute(select(Lesson.id).where(Lesson.id.in_([held_id, copy.id])).with_for_update())
        video = await lessons_with_video(db, [held_id, copy.id])
        copy_video, held_video = copy.id in video, held_id in video
        what = f"{copy.title!r} ({key})"
        elsewhere = await db.scalar(
            select(SectionLesson.id).join(Section, Section.id == SectionLesson.section_id)
            .where(SectionLesson.lesson_id == copy.id, Section.course_id != course.id).limit(1))
        if elsewhere is not None:
            # another course links this copy (e.g. reuse_from): merging would switch that course's lesson too
            log(f"note: {what}: this course's copy is also linked from another course; not merged (merge by hand)")
            stats["lesson copies not merged (also used by another course)"] += 1
            continue
        previews = dict((await db.execute(select(Lesson.id, Lesson.is_preview).where(Lesson.id.in_([held_id, copy.id])))).all())
        if previews.get(held_id) != previews.get(copy.id):
            # the free-preview flag is on the row: a merge would drop it here, or spread it to every course
            log(f"note: {what}: the copy and the shared lesson differ in free preview; not merged (merge by hand)")
            stats["lesson copies not merged (free preview differs)"] += 1
            continue
        if copy_video and held_video:
            log(f"warning: {what}: this course's copy and the shared lesson both have a video; both are kept (merge by hand)")
            stats["lesson copies not merged (both have a video)"] += 1
            continue
        if protect and (copy_video or await learner_refs(db, [copy.id], [], [])):
            log(f"note: {what}: this published course's copy has a video or learner records; left as it is")
            stats["lesson copies left as they are (published course)"] += 1
            continue
        winner, loser = (copy.id, held_id) if copy_video else (held_id, copy.id)
        refs = await learner_refs(db, [loser], [], [])
        if refs:
            detail = ", ".join(f"{n} {name}" for name, n in refs.most_common())
            log(f"note: {what}: the lesson that would go has learner records ({detail}); not merged")
            stats["lesson copies not merged (learner records)"] += 1
            continue
        keep_loser = protect or (library_only and await _in_published_course(db, loser))
        await _move_links(db, loser, winner)
        if winner == copy.id:
            # the copy has the video: it becomes the library lesson
            await db.execute(update(Lesson).where(Lesson.id == held_id).values(key=None))
            await db.execute(update(Lesson).where(Lesson.id == copy.id).values(key=key))
            stats["lesson copies merged (the copy has the video and takes the key)"] += 1
        else:
            stats["lesson copies merged (relinked to the shared lesson)"] += 1
        if keep_loser:
            log(f"note: {what}: merged; the old row {loser} is a published course's and is kept, unlinked")
            stats["merged rows kept unlinked (published course)"] += 1
        else:
            await db.execute(update(Lesson).where(Lesson.id == loser).values(key=None))
            await db.execute(delete(Lesson).where(Lesson.id == loser))
            stats["merged rows removed"] += 1
        log(f"merged: {what} -> lesson {winner}")
        changed = True
    return changed


async def import_outline(slug: str, *, replace: bool = False, clear_progress: bool = False, dry_run: bool = False, bundle: dict | None = None, log=print, library_only: bool = False, rebuild_published: bool = False) -> dict:
    """library_only (the content library API): a new course or one that is Coming soon may be changed in any way; a
    Published one only updated in place (owner 19 Dec, "safe auto-update": replace is refused, so nothing is
    deleted and learner records stay), unless `rebuild_published` is set with replace (OC3, owner 24 Dec: rebuilding
    an old YouTube course in place; see the module docstring); a Draft or Archived one not at all (the importer
    would make it Coming soon)."""
    if bundle is None:
        raise BundleError("no bundle given")
    if rebuild_published and not replace:
        raise BundleError("rebuild_published only works with replace")
    problems = check_bundle(bundle, slug)
    if problems:
        raise BundleError("bundle problems:\n  " + "\n  ".join(problems))
    stats: Counter = Counter()
    mapping: dict[str, str] = {}
    async with AsyncSessionLocal() as db:
        # One import of a course at a time, across processes (API, the admin script): held until commit or rollback.
        await db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:k))"), {"k": f"import_course_outline:{slug}"})
        # P10-12: courses share lessons (and a merge moves other courses' links), so outline imports of different
        # courses run one at a time too. Taken after the course's own lock, always in this order.
        await db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:k))"), {"k": "import_course_outline:shared-lessons"})
        course = await _load_course(db, slug)
        if library_only and course is not None and course.status not in (CourseStatus.COMING_SOON, CourseStatus.PUBLISHED):
            raise ImportRefused(
                f"{slug} is {course.status.value}: the content library only creates new courses and updates Coming soon "
                "and Published ones (nothing changed)."
            )
        owner_id = await _owner_id(db, course)
        # A Published course changed through the content library: quizzes with attempts are protected.
        protect = library_only and course is not None and course.status == CourseStatus.PUBLISHED

        if course is not None and course.status == CourseStatus.PUBLISHED and replace and not rebuild_published:
            raise ImportRefused(f"{slug} is PUBLISHED: --replace is refused for published courses (nothing changed)")

        if replace and course is not None:
            plan = removal_plan(course, bundle)
            lesson_ids = list({link.lesson_id for link in plan["lesson_links"]})
            quiz_ids = list({link.quiz_id for link in plan["quiz_links"]})
            section_ids = [s.id for s in plan["sections"]]
            await _lock(db, lesson_ids, quiz_ids, section_ids)
            plan_lab_ids = list({a.lab_id for a in plan["lab_attachments"]})
            if plan_lab_ids:
                # lab rows too (OC3 review): a learner marking a lab done mid-run then waits, and fails on its key
                # once the lab is gone, instead of its progress row cascading away without a backup
                await db.execute(select(Lab.id).where(Lab.id.in_(plan_lab_ids)).with_for_update())
            yt_lessons: set = set()
            yt_labs: set = set()
            if rebuild_published:
                # OC3: lessons and labs whose only video is a YouTube link are deleted (after the backup), unless
                # another course still links them
                yt_lessons = await youtube_only_lessons(db, lesson_ids) - await _used_elsewhere(
                    db, SectionLesson, SectionLesson.lesson_id, lesson_ids, {link.id for link in plan["lesson_links"]})
                all_lab_ids = list({a.lab_id for a in plan["lab_attachments"]})
                yt_labs = await youtube_only_labs(db, all_lab_ids) - await _used_elsewhere(
                    db, CourseLabAttachment, CourseLabAttachment.lab_id, all_lab_ids,
                    {a.id for a in plan["lab_attachments"]})
            # Only labs that would really be deleted: a lab still in another course, or with a video, is only
            # unlinked, so its learners' progress stays (apply_removals uses the same two checks).
            lab_ids = list({a.lab_id for a in plan["lab_attachments"]})
            shared_labs = await _used_elsewhere(db, CourseLabAttachment, CourseLabAttachment.lab_id, lab_ids,
                                                {a.id for a in plan["lab_attachments"]})
            video_labs = await labs_with_video(db, lab_ids) - yt_labs
            lab_ids = [lid for lid in lab_ids if lid not in shared_labs and lid not in video_labs]
            refs = await learner_refs(db, lesson_ids, quiz_ids, section_ids, lab_ids, youtube_lessons=yt_lessons)
            progress_ids: list = []
            progress_n = bookmark_n = 0
            post_ids: list = []
            if clear_progress and (refs.pop("lesson progress", 0) + refs.pop("lesson bookmarks", 0)
                                   + refs.pop("community posts", 0)):
                # only lessons that are really deleted: a lesson also linked from another course stays, and so
                # does its progress (it still counts there)
                shared = await _used_elsewhere(db, SectionLesson, SectionLesson.lesson_id, lesson_ids,
                                               {link.id for link in plan["lesson_links"]})
                kept = await lessons_with_video(db, lesson_ids) - yt_lessons  # unlinked, not deleted: progress stays
                progress_ids = [lid for lid in lesson_ids if lid not in shared and lid not in kept]
                if progress_ids:
                    progress_n = await db.scalar(select(func.count()).select_from(LessonProgress)
                                                 .where(LessonProgress.lesson_id.in_(progress_ids)))
                    bookmark_n = await db.scalar(select(func.count()).select_from(LessonBookmark)
                                                 .where(LessonBookmark.lesson_id.in_(progress_ids)))
                    post_ids = await _post_tree(db, progress_ids)
            attempt_ids: list = []
            attempts_n = 0
            if clear_progress and refs.pop("quiz attempts", 0):
                # only quizzes that are really deleted: a quiz also linked from another course stays, and so do
                # its attempts
                shared_q = await _used_elsewhere(db, SectionQuiz, SectionQuiz.quiz_id, quiz_ids,
                                                 {link.id for link in plan["quiz_links"]})
                attempt_ids = [qid for qid in quiz_ids if qid not in shared_q]
                if attempt_ids:
                    attempts_n = await db.scalar(select(func.count()).select_from(QuizAttempt)
                                                 .where(QuizAttempt.quiz_id.in_(attempt_ids)))
            if refs:
                detail = ", ".join(f"{n} {name}" for name, n in refs.most_common())
                raise ImportRefused(
                    f"refused: --replace would remove {len(lesson_ids)} lessons, {len(quiz_ids)} quizzes, {len(lab_ids)} labs and {len(section_ids)} sections "
                    f"that learner records still point at ({detail}). Nothing changed."
                )
            video_ids = await lessons_with_video(db, lesson_ids) - yt_lessons
            if yt_lessons or yt_labs:
                log(f"rebuild: --replace deletes {len(yt_lessons)} YouTube-only lessons and {len(yt_labs)} YouTube-only "
                    "labs (their YouTube links and pipeline rows are kept in the backup)")
            with_video = sorted({link.lesson.title for link in plan["lesson_links"] if link.lesson_id in video_ids})
            if with_video:
                log(f"warning: --replace unlinks {len(with_video)} lessons that have a video (kept, not deleted): "
                    + "; ".join(with_video[:20]) + (" ..." if len(with_video) > 20 else ""))
            if dry_run:
                log(f"dry run: would back up the current structure ({len(course.sections)} sections) to Blob first")
                if progress_n or bookmark_n:
                    log(f"dry run: would back up and delete {progress_n} lesson progress rows and {bookmark_n} "
                        "lesson bookmarks on removed lessons")
                if attempts_n:
                    log(f"dry run: would back up and delete {attempts_n} quiz attempts on removed quizzes")
                if post_ids:
                    log(f"dry run: would back up and delete {len(post_ids)} community posts (with replies) on removed lessons")
            else:
                # written before anything is removed; if the upload fails the exception aborts the run and
                # the transaction is rolled back with nothing changed
                name = await backup(db, course, progress_ids if (progress_n or bookmark_n) else None,
                                    attempt_ids if attempts_n else None, post_ids or None,
                                    yt_lessons or None, yt_labs or None)
                log(f"backup: {name}")
            if progress_n:
                res = await db.execute(delete(LessonProgress).where(LessonProgress.lesson_id.in_(progress_ids)))
                log(f"cleared {res.rowcount} lesson progress rows on removed lessons (they are in the backup)")
                stats["cleared lesson progress"] = res.rowcount
            if bookmark_n:
                res = await db.execute(delete(LessonBookmark).where(LessonBookmark.lesson_id.in_(progress_ids)))
                log(f"cleared {res.rowcount} lesson bookmarks on removed lessons (they are in the backup)")
                stats["cleared lesson bookmarks"] = res.rowcount
            if post_ids:
                await db.execute(delete(CommunityUpvote).where(CommunityUpvote.post_id.in_(post_ids)))
                await db.execute(delete(CommunityReport).where(CommunityReport.post_id.in_(post_ids)))
                await db.execute(delete(community_post_tags).where(community_post_tags.c.community_post_id.in_(post_ids)))
                # one statement: Postgres checks the reply -> parent key at its end, so order inside doesn't matter
                res = await db.execute(delete(CommunityPost).where(CommunityPost.id.in_(post_ids)))
                log(f"cleared {res.rowcount} community posts (with replies) on removed lessons (they are in the backup)")
                stats["cleared community posts"] = res.rowcount
            if attempts_n:
                res = await db.execute(delete(QuizAttempt).where(QuizAttempt.quiz_id.in_(attempt_ids)))
                log(f"cleared {res.rowcount} quiz attempts on removed quizzes (they are in the backup)")
                stats["cleared quiz attempts"] = res.rowcount
            removed = await apply_removals(db, plan, log, youtube_lessons=yt_lessons, youtube_labs=yt_labs)
            stats.update({f"removed {k}": v for k, v in removed.items()})
            await db.flush()
            course = await _load_course(db, slug)

        if course is not None and await merge_copies(db, course, bundle, protect=protect, library_only=library_only,
                                                     log=log, stats=stats):
            await db.flush()
            db.expire_all()  # the merge changed rows with plain SQL: read the course again
            course = await _load_course(db, slug)

        created = course is None
        if created:
            course = Course(title=bundle["title"], slug=slug, instructor_id=owner_id, status=CourseStatus.COMING_SOON,
                            included_in_subscription=True, certificate_enabled=True, highlights=[], includes=[],
                            who_this_is_for=[], prerequisites=[], learning_outcomes=[])
            db.add(course)
            await db.flush()
            await db.refresh(course, attribute_names=["tools", "sections", "lab_attachments"])
            stats["course created"] += 1
        course.title = bundle["title"]
        if course.status != CourseStatus.PUBLISHED and course.status != CourseStatus.COMING_SOON:
            log(f"status {course.status.value} -> COMING_SOON")
            course.status = CourseStatus.COMING_SOON
        page = bundle.get("page") or {}
        for key in PAGE_KEYS:
            if page.get(key):
                setattr(course, key, page[key])
        if page.get("tools"):
            tools = await update_mixed_tools(db, list(course.tools), page["tools"], None)
            if tools is not None:
                course.tools = tools

        sections_by_title = {s.title: s for s in course.sections}
        shared_lessons, shared_labs = await _shared_with_other_courses(db, course)
        # P10-02: lessons and labs are matched by key first, anywhere in this course, then by title
        lesson_keys, lab_keys = _bundle_keys(bundle)
        links_by_key: dict = {}
        for s in course.sections:
            for link in s.lesson_links:
                if link.lesson.key:
                    links_by_key.setdefault(link.lesson.key, link)
        to_claim = {links_by_key[k].id for k in lesson_keys if k in links_by_key}  # existing links the bundle names by key
        claimed: set = set()  # existing lesson link ids matched to the bundle
        rekeyed: set = set()  # lesson ids whose key the bundle changed (old key gone from it): keyed all the same
        lesson_key_holder = await keyed(db, Lesson, lesson_keys)  # key -> lesson id, any course
        all_attachments = list(course.lab_attachments)
        atts_by_key = {a.lab.key: a for a in all_attachments if a.lab.key}
        labs_to_claim = {atts_by_key[k] for k in lab_keys if k in atts_by_key}
        all_lab_titles = {lab_spec["title"] for s in bundle["sections"] for lab_spec in s.get("labs", [])}
        claimed_labs: set = set()
        lab_key_holder = await keyed(db, Lab, lab_keys)
        labs_by_title = {a.lab.title: a for a in all_attachments}
        n_sections = len(bundle["sections"])
        for s_order, spec in enumerate(bundle["sections"]):
            section = sections_by_title.pop(spec["title"], None)
            if section is None:
                section = Section(course_id=course.id, title=spec["title"], order=s_order)
                db.add(section)
                await db.flush()
                await db.refresh(section, attribute_names=["lesson_links", "quiz_links"])
                stats["sections new"] += 1
            section.order = s_order
            own_links = list(section.lesson_links)
            links = {link.lesson.title: link for link in own_links if link.id not in to_claim and link.id not in claimed}
            slots = _section_slots(spec)
            for li, lspec in enumerate(spec["lessons"]):
                order = slots[("lesson", li)]
                key = clean_key(lspec.get("key"))
                rf = lspec.get("reuse_from")
                link = links_by_key.get(key) if key else None
                if link is not None:
                    if link.section_id != section.id:
                        link.section = section  # the bundle moved it to another section: same lesson, same id
                        stats["lessons moved to another section (by key)"] += 1
                    if link.lesson.title != lspec["title"] and not rf:  # a keyed match: the library lesson, in every course
                        link.lesson.title = lspec["title"]
                        stats["lessons renamed (by key)"] += 1
                else:
                    cand = links.get(lspec["title"])
                    if cand is not None and (key is None or cand.lesson.key in (None, key) or cand.lesson.key not in lesson_keys):
                        link = links.pop(lspec["title"])
                        if key and cand.lesson.key not in (None, key) and key not in lesson_key_holder:
                            # the bundle changed this lesson's key (the old one is no longer in it): same lesson, new key
                            log(f"note: lesson {lspec['title']!r} key changed {cand.lesson.key!r} -> {key!r}")
                            cand.lesson.key = None
                            rekeyed.add(cand.lesson.id)  # still a keyed (library) lesson: it gets the new key below
                            stats["lesson keys changed"] += 1
                if link is not None:
                    claimed.add(link.id)
                if link is None:
                    lesson = await _find_recorded(db, rf) if rf else None
                    if lesson is not None:
                        stats["lessons linked from " + rf["course"]] += 1
                    elif key and key in lesson_key_holder and not rf:
                        lesson = await db.get(Lesson, lesson_key_holder[key])
                        if await db.scalar(select(SectionLesson.id).where(SectionLesson.lesson_id == lesson.id).limit(1)) is None:
                            stats["unlinked lessons linked again (by key)"] += 1  # e.g. left by --replace
                        else:
                            # P10-12: the library lesson another course already has: link the same row here
                            stats["lessons shared with another course (by key)"] += 1
                        if await _keeps_video(db, lesson):
                            if lspec.get("notes"):
                                lesson.body_content = lspec["html"]
                        else:
                            _fill_lesson(lesson, lspec)
                        lesson.title = lspec["title"]
                    if lesson is None:
                        if rf:
                            log(f"warning: {lspec['title']!r} was not found in {rf['course']}; added as a new lesson instead")
                            stats["recorded lessons not found (added as new)"] += 1
                        lesson = Lesson(instructor_id=owner_id, title=lspec["title"], type=LessonType.TEXT, is_preview=False)
                        db.add(lesson)
                        await db.flush()
                        stats["lessons new"] += 1
                        _fill_lesson(lesson, lspec)
                    link = SectionLesson(section_id=section.id, lesson_id=lesson.id, order=order)
                    db.add(link)
                else:
                    lesson = link.lesson
                    if rf or (lesson.id in shared_lessons and not (key and (lesson.key == key or lesson.id in rekeyed))):
                        # a lesson linked from another course (reuse_from), or a keyless one another course also
                        # uses: never edited from here. A keyed lesson is the library's, the same in every bundle.
                        stats["shared lessons left as they are"] += 1
                    elif await _keeps_video(db, lesson):
                        if lspec.get("notes"):
                            lesson.body_content = lspec["html"]
                        stats["lessons with a video kept"] += 1
                    else:
                        _fill_lesson(lesson, lspec)
                        stats["lessons updated"] += 1
                if key and lesson.key is None and key not in lesson_key_holder and (
                        rf or (lesson.id in shared_lessons and lesson.id not in rekeyed)):
                    # a keyless lesson another course also uses (matched by title): a key would make it editable
                    # from any bundle, which that course never chose
                    log(f"note: {lspec['title']!r} is another course's lesson (reuse_from) or also used by one; it keeps no "
                        "key (set one by hand)")
                    stats["shared lessons left without a key"] += 1
                elif key and lesson.key is None and key not in lesson_key_holder:
                    lesson.key = key
                    lesson_key_holder[key] = lesson.id
                    stats["lesson keys set"] += 1
                link.order = order
                if lspec.get("key"):
                    mapping[lspec["key"]] = str(lesson.id)
            order = len(slots)
            for link in own_links:
                if link.id in claimed or link.id in to_claim:
                    continue
                link.order = order
                order += 1
                stats["lessons not in the bundle (left in place)"] += 1
                log(f"note: lesson {spec['title']!r} / {link.lesson.title!r} is not in the bundle; left in place (use --replace to remove it)")

            for ki, lab_spec in enumerate(spec.get("labs", [])):
                # a lab sits right after the lesson it practises (after_lesson)
                lk = lab_key(slug, lab_spec.get("key"))
                attachment = atts_by_key.get(lk) if lk else None
                if attachment is None:
                    cand = labs_by_title.get(lab_spec["title"])
                    if cand is not None and cand not in claimed_labs and (
                        cand.lab.key is None or cand.lab.key == lk or cand.lab.key not in lab_keys
                    ):
                        attachment = cand
                        if lk and cand.lab.key not in (None, lk) and lk not in lab_key_holder:
                            log(f"note: lab {lab_spec['title']!r} key changed {cand.lab.key!r} -> {lk!r}")
                            cand.lab.key = None
                            stats["lab keys changed"] += 1
                elif attachment.lab.title != lab_spec["title"] and attachment.lab_id not in shared_labs:
                    attachment.lab.title = lab_spec["title"]
                    stats["labs renamed (by key)"] += 1
                if attachment is None:
                    lab = None
                    if lk and lk in lab_key_holder:
                        held = await db.get(Lab, lab_key_holder[lk])
                        if await db.scalar(select(CourseLabAttachment.id).where(CourseLabAttachment.lab_id == held.id).limit(1)) is None:
                            lab = held  # an unattached lab with this key: attach it again
                            lab.title = lab_spec["title"]
                            stats["unattached labs attached again (by key)"] += 1
                        else:
                            log(f"note: key {lk!r} belongs to a lab of another course; {lab_spec['title']!r} is added "
                                "as this course's own lab without the key")
                            stats["lab keys held by another course (not shared)"] += 1
                    if lab is None:
                        lab = Lab(instructor_id=owner_id, title=lab_spec["title"])
                        db.add(lab)
                        await db.flush()
                        stats["labs new"] += 1
                    attachment = CourseLabAttachment(course_id=course.id, lab_id=lab.id, section_id=section.id, order=order)
                    attachment.lab = lab
                    db.add(attachment)
                    labs_by_title[lab_spec["title"]] = attachment
                    existed = False
                else:
                    lab = attachment.lab
                    existed = True
                claimed_labs.add(attachment)
                if lab.id in shared_labs:
                    stats["shared labs left as they are"] += 1
                else:
                    if existed:
                        stats["labs updated"] += 1
                    lab.description = lab_spec["html"]
                    lab.duration_seconds = lab_spec["minutes"] * 60
                if lk and lab.key is None and lk not in lab_key_holder:
                    lab.key = lk
                    lab_key_holder[lk] = lab.id
                    stats["lab keys set"] += 1
                attachment.section_id = section.id
                attachment.order = slots[("lab", ki)]
            # labs of this section that are not in the bundle (renamed or dropped): after everything, before the quiz
            for attachment in sorted(all_attachments, key=lambda a: a.order):
                if (attachment.section_id == section.id and attachment not in claimed_labs and attachment not in labs_to_claim
                        and attachment.lab.title not in all_lab_titles):
                    attachment.order = order
                    order += 1
                    stats["labs not in the bundle (left in place)"] += 1
                    log(f"note: lab {spec['title']!r} / {attachment.lab.title!r} is not in the bundle; left in place (use --replace to remove it)")

            qspec = spec.get("quiz")
            if qspec:
                qt = qspec.get("title") or quiz_title(spec["title"])
                qlink = next((q for q in section.quiz_links if q.quiz.title == qt), None)
                if qlink is None:
                    quiz = Quiz(instructor_id=owner_id, title=qt)
                    db.add(quiz)
                    await db.flush()
                    qlink = SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=order)
                    db.add(qlink)
                    stats["quizzes new"] += 1
                else:
                    quiz = qlink.quiz
                    stats["quizzes updated"] += 1
                qlink.order = order
                order += 1
                quiz.description = f"Ten questions on “{spec['title']}”, each answer explained."
                quiz.duration_seconds = 15 * 60
                await write_questions(db, quiz, qspec["questions"], protect=protect, log=log, stats=stats)
            for qlink in section.quiz_links:
                if qlink.order < order and (not qspec or qlink.quiz.title != (qspec.get("title") or quiz_title(spec["title"]))):
                    qlink.order = order  # an older quiz in the section goes last
                    order += 1
        for i, (title, section) in enumerate(sections_by_title.items()):
            section.order = n_sections + i
            stats["sections not in the bundle (left in place)"] += 1
            log(f"note: section {title!r} is not in the bundle; left in place (use --replace to remove it)")

        await db.flush()
        # Owner, 23 Dec (BLUEPRINT v53): lesson 1 and lab 1 of every course are free previews.
        previews = await ensure_free_previews_for(db, course.id)
        for change in previews.changes:
            log(f"free preview: {change}")
        if previews.changes:
            for note in await shared_with(db, course, previews.lesson, previews.lab):
                log(f"note: free preview row {note} (a preview there too)")
        stats["free previews set"] += len(previews.changes)
        await db.flush()
        status_name = course.status.value
        if dry_run:
            await db.rollback()
        else:
            await db.commit()
    log(json.dumps({"lesson_ids": dict(sorted(mapping.items()))}, ensure_ascii=False))
    verb = "would import" if dry_run else ("created" if created else "updated")
    log(f"{verb} {slug} ({status_name}): " + ", ".join(f"{v} {k}" for k, v in sorted(stats.items())))
    log(f"page: /courses/{slug}")
    return {"stats": dict(stats), "mapping": mapping, "created": created}


async def _shared_with_other_courses(db, course: Course) -> tuple[set, set]:
    """Lesson and lab ids of this course that another course also uses (editing them would change that course)."""
    lesson_ids = [link.lesson_id for s in course.sections for link in s.lesson_links]
    lab_ids = [a.lab_id for a in course.lab_attachments]
    lessons: set = set()
    labs: set = set()
    if lesson_ids:
        rows = await db.execute(
            select(SectionLesson.lesson_id).join(Section, Section.id == SectionLesson.section_id)
            .where(SectionLesson.lesson_id.in_(lesson_ids), Section.course_id != course.id)
        )
        lessons = {r[0] for r in rows.all()}
    if lab_ids:
        rows = await db.execute(
            select(CourseLabAttachment.lab_id).where(CourseLabAttachment.lab_id.in_(lab_ids), CourseLabAttachment.course_id != course.id)
        )
        labs = {r[0] for r in rows.all()}
    return lessons, labs


def _fill_lesson(lesson: Lesson, spec: dict) -> None:
    lesson.type = LessonType.TEXT
    lesson.body_content = spec["html"]
    lesson.duration_seconds = spec["minutes"] * 60


def main(argv: list[str]) -> None:
    args = [a for a in argv if not a.startswith("--")]
    flags = {a for a in argv if a.startswith("--") and not a.startswith("--bundle=")}
    paths = [a.removeprefix("--bundle=") for a in argv if a.startswith("--bundle=")]
    unknown = flags - {"--replace", "--clear-progress", "--rebuild-published", "--dry-run"}
    if len(args) != 1 or unknown or len(paths) != 1:
        raise SystemExit("usage: python -m app.scripts.import_course_outline <slug> --bundle=PATH "
                         "[--replace [--clear-progress] [--rebuild-published]] [--dry-run]\n(courses normally load from wm-content through "
                         "the content library API; this is for a bundle file built there by hand)")
    if "--clear-progress" in flags and "--replace" not in flags:
        raise SystemExit("--clear-progress only works with --replace")
    if "--rebuild-published" in flags and "--replace" not in flags:
        raise SystemExit("--rebuild-published only works with --replace")
    try:
        bundle = load_bundle(args[0], pathlib.Path(paths[0]))
        asyncio.run(import_outline(args[0], bundle=bundle, replace="--replace" in flags,
                                   clear_progress="--clear-progress" in flags, dry_run="--dry-run" in flags,
                                   rebuild_published="--rebuild-published" in flags))
    except (BundleError, ImportRefused) as e:
        raise SystemExit(str(e)) from e


if __name__ == "__main__":
    main(sys.argv[1:])
