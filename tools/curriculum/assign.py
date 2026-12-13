"""`assign-ids <slug>`: after the LMS import, give every generated job its real lesson id.

Reads the public catalog API (`/api/catalog/courses/<slug>`, which also serves coming-soon courses), matches
the LMS lessons to the outline by section title + lesson title, and writes `jobs/<slug>/<nnn>-<lesson id>.json`
into a wm-course-renderer checkout (`--renderer PATH`; then open a PR in the renderer)
from each lesson's generated `curriculum/lessons/<key>/job.json`, retargeted to this course. Every file gets
`"hold": true`, so the daily run leaves it alone until the owner approves the course (remove the hold then).
The key -> lesson id mapping is kept in `curriculum/<slug>/ids.json`.
"""

from __future__ import annotations

import json
import re
import urllib.request
from pathlib import Path

from .core import course_dir, course_title, iter_lessons, lesson_dir, load_outline, read_json, write_json
from . import core
from .jobfile import retarget

API = "https://api.webmagicinformatica.com/api/catalog/courses/{slug}"
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I)


def norm(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower())


def fetch_course(slug: str, api: str = API) -> dict:
    url = api.format(slug=slug)
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "wm-lms-curriculum/assign-ids"})
    with urllib.request.urlopen(req, timeout=30) as res:  # noqa: S310 (fixed https URL)
        return json.loads(res.read().decode("utf-8"))


def lms_index(course: dict) -> dict[tuple[str, str], dict]:
    out = {}
    for s in course.get("sections", []):
        for l in s.get("lessons", []):
            out[(norm(s["title"]), norm(l["title"]))] = l
    return out


def assign_ids(slug: str, *, course: dict | None = None, api: str = API, dry_run: bool = False, hold: bool = True, log=print) -> dict:
    outline = load_outline(slug)
    course = course if course is not None else fetch_course(slug, api)
    if course.get("slug") not in (None, slug):
        raise SystemExit(f"the API returned course {course.get('slug')!r}, not {slug!r}")
    index = lms_index(course)
    folder = core.jobs_dir() / slug
    stats = {"written": 0, "unchanged": 0, "not_in_lms": 0, "not_generated": 0, "has_video": 0, "recorded": 0}
    ids: dict[str, str] = {}
    width = max(3, len(str(len(iter_lessons(outline)))))
    for r in iter_lessons(outline):
        if r.key is None:
            stats["recorded"] += 1
            continue
        lms = index.get((norm(r.section_title), norm(r.lesson["title"])))
        if lms is None or not UUID.match(str(lms.get("id", ""))):
            stats["not_in_lms"] += 1
            log(f"not in the LMS yet: {r.section_title} / {r.lesson['title']}")
            continue
        lesson_id = lms["id"].lower()
        ids[r.key] = lesson_id
        if lms.get("type") == "VIDEO" or lms.get("video_url"):
            stats["has_video"] += 1
            continue
        src = lesson_dir(r.key) / "job.json"
        if not src.exists():
            stats["not_generated"] += 1
            continue
        meta_p = lesson_dir(r.key) / "meta.json"
        meta = read_json(meta_p) if meta_p.exists() else {}
        job = retarget(read_json(src), meta, slug=slug, course_title=course_title(outline), lesson_id=lesson_id, lesson_title=r.lesson["title"])
        if hold:
            job["hold"] = True
        target = folder / f"{r.position:0{width}d}-{lesson_id}.json"
        # an earlier run may have used another position for the same lesson: remove it (never touch others)
        for old in folder.glob(f"*-{lesson_id}.json") if folder.exists() else []:
            if old != target and not dry_run:
                old.unlink()
        if target.exists() and read_json(target) == job:
            stats["unchanged"] += 1
            continue
        if not dry_run:
            write_json(target, job)
        stats["written"] += 1
    if not dry_run:
        write_json(course_dir(slug) / "ids.json", dict(sorted(ids.items())))
    log(f"{slug}: " + ", ".join(f"{v} {k.replace('_', ' ')}" for k, v in stats.items()) + (" (dry run, nothing written)" if dry_run else ""))
    return stats


def load_course_file(path: str | Path) -> dict:
    return read_json(Path(path))
