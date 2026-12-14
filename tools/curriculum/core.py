"""Shared pieces of the curriculum generator: paths, outline checks, lesson keys, usage and cost maths.

Nothing in this module talks to the network or needs the `anthropic` package, so the unit tests in
tools/tests/test_curriculum.py can import it anywhere.

The generator lives in wm-lms (private). It still needs a checkout of the public renderer repository
(webmagicinformatica/wm-course-renderer) for two things: the script guide the writer follows
(`docs/script-guide.md`) and the job validator (`node src/cli.js validate-jobs --strict`). `assign-ids` also
writes the held job files into a renderer checkout. Where that checkout is: `--renderer PATH`, else the
RENDERER_DIR environment variable, else `.renderer/` in this repository (the Curriculum workflow checks it out
there), else a `wm-course-renderer` folder next to this repository.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import threading
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CUR = ROOT / "curriculum"
INPUTS = CUR / "_inputs"
LESSONS = CUR / "lessons"
# Where build-lms-bundle writes: straight into the importer's data folder.
OUTLINES = ROOT / "backend" / "app" / "scripts" / "data" / "outlines"
# Renderer `jobs/` folder for assign-ids. None = `<renderer checkout>/jobs` (the tests point it at a temp folder).
JOBS: Path | None = None
RENDERER: Path | None = None  # set by --renderer

MODEL = "claude-opus-5-5"
EFFORT = "high"
MAX_TOKENS = 64000
FALLBACK_BETA = "server-side-fallback-2026-07-01"
SITE = "https://webmagicinformatica.com"
BRAND = "WebMagic Informatica"
VOICE = "kokoro:am_fenrir"

# USD per million tokens for claude-opus-5-5 (owner brief, 13 Dec 2026). A 5-minute cache write costs
# 1.25x the input price. The Message Batches API takes 50% off every line.
PRICES = {"input": 4.00, "cache_write": 5.00, "cache_read": 0.20, "output": 20.00}
BATCH_DISCOUNT = 0.5

SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,99}$")
REF = re.compile(r"^[a-z0-9][a-z0-9-]*\.\d{2,3}$")
LESSON_KINDS = ("reuse", "new", "course", "recorded")


class OutlineError(ValueError):
    pass


def _is_renderer(p: Path | None) -> bool:
    return p is not None and (p / "src" / "cli.js").is_file() and (p / "docs" / "script-guide.md").is_file()


def renderer_dir(*, explicit: bool = False) -> Path:
    """The renderer checkout (see the module docstring). With explicit=True only --renderer or RENDERER_DIR count,
    so nothing is ever written into a checkout that was merely found next to this repository."""
    env = os.environ.get("RENDERER_DIR", "").strip()
    named = RENDERER if RENDERER is not None else (Path(env).expanduser() if env else None)
    if named is not None:  # a path someone gave: use it or stop, never fall back to another checkout
        if _is_renderer(named.resolve()):
            return named.resolve()
        raise OutlineError(f"{named} is not a wm-course-renderer checkout (no src/cli.js or docs/script-guide.md)")
    if explicit:
        raise OutlineError("say which wm-course-renderer checkout to write to: --renderer PATH (or RENDERER_DIR)")
    for p in (ROOT / ".renderer", ROOT.parent / "wm-course-renderer"):
        if _is_renderer(p.resolve()):
            return p.resolve()
    raise OutlineError(
        "a wm-course-renderer checkout is needed (script guide and job validator): "
        "git clone https://github.com/webmagicinformatica/wm-course-renderer .renderer, or pass --renderer PATH"
    )


def jobs_dir() -> Path:
    return JOBS if JOBS is not None else renderer_dir(explicit=True) / "jobs"


def read_json(path: Path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write_json(path: Path, data, *, compact: bool = False) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, indent=None if compact else 2)
    path.write_text(text + "\n", encoding="utf-8")


def course_dir(slug: str) -> Path:
    if not SLUG.match(slug or ""):
        raise OutlineError(f"bad course slug: {slug!r}")
    return CUR / slug


def outline_path(slug: str) -> Path:
    return course_dir(slug) / "outline.json"


def course_url(slug: str) -> str:
    return f"{SITE}/courses/{slug}"


# ---------------------------------------------------------------------------------------------
# Lessons and their keys
# ---------------------------------------------------------------------------------------------


@dataclass(frozen=True)
class LessonRef:
    """One lesson placement in a course outline."""

    key: str | None  # where its files live under curriculum/lessons/ (None: an already-recorded lesson)
    position: int  # 1-based position in the course (the job file's <nnn>)
    section_index: int  # 1-based
    section_title: str
    lesson: dict
    shared: bool  # True when the key is a library/domain ref (generated once, reused by every course)


def lesson_key(slug: str, lesson: dict, course_only_index: int) -> str | None:
    """`ref` for shared lessons, `<slug>.<nn>` for course-only lessons, None for an already-recorded one.

    A lesson may carry an explicit `key` (kept stable when the outline is reordered)."""
    if lesson.get("kind") == "recorded":
        return None
    if lesson.get("key"):
        return lesson["key"]
    if lesson.get("ref"):
        return lesson["ref"]
    return f"{slug}.{course_only_index:02d}"


def iter_lessons(outline: dict) -> list[LessonRef]:
    out: list[LessonRef] = []
    slug = outline["slug"]
    position = 0
    course_only = 0
    for si, section in enumerate(outline["sections"], start=1):
        for lesson in section["lessons"]:
            position += 1
            if lesson.get("kind") != "recorded" and not lesson.get("ref") and not lesson.get("key"):
                course_only += 1
            key = lesson_key(slug, lesson, course_only)
            out.append(LessonRef(key, position, si, section["title"], lesson, bool(lesson.get("ref")) and not lesson.get("key")))
    return out


def lesson_dir(key: str) -> Path:
    if not key or not re.match(r"^[a-z0-9][a-z0-9.-]*$", key) or ".." in key:
        raise OutlineError(f"bad lesson key: {key!r}")
    return LESSONS / key


def placeholder_id(key: str) -> str:
    """A UUID-shaped placeholder lesson_id, stable per key, replaced by `assign-ids` (as in docs/writer-brief.md)."""
    return "00000000-0000-4000-8000-" + hashlib.sha256(key.encode()).hexdigest()[:12]


def quiz_path(slug: str, section_index: int) -> Path:
    return course_dir(slug) / "quizzes" / f"{section_index:02d}.json"


def lab_path(slug: str, section_index: int, lab_index: int) -> Path:
    return course_dir(slug) / "labs" / f"{section_index:02d}-{lab_index}.md"


# ---------------------------------------------------------------------------------------------
# Outline checks
# ---------------------------------------------------------------------------------------------


def validate_outline(outline: dict) -> list[str]:
    """Problems that would break generation or the LMS import. Empty list: the outline is usable."""
    errs: list[str] = []
    if not isinstance(outline, dict):
        return ["outline is not a JSON object"]
    if not SLUG.match(str(outline.get("slug", ""))):
        errs.append("slug must be lowercase letters, digits and hyphens")
    if not str(outline.get("title", "")).strip():
        errs.append("title is missing")
    sections = outline.get("sections")
    if not isinstance(sections, list) or not sections:
        return errs + ["sections must be a non-empty list"]
    seen_sections: set[str] = set()
    for si, s in enumerate(sections, start=1):
        where = f"section {si}"
        title = str(s.get("title", "")).strip()
        if not title:
            errs.append(f"{where}: title is missing")
        elif title.lower() in seen_sections:
            errs.append(f"{where}: duplicate section title {title!r} (the LMS import matches sections by title)")
        seen_sections.add(title.lower())
        lessons = s.get("lessons")
        if not isinstance(lessons, list) or not lessons:
            errs.append(f"{where}: no lessons")
            continue
        seen_lessons: set[str] = set()
        for li, l in enumerate(lessons, start=1):
            lw = f"{where} lesson {li}"
            lt = str(l.get("title", "")).strip()
            if not lt:
                errs.append(f"{lw}: title is missing")
            elif len(lt) > 255:
                errs.append(f"{lw}: title is longer than 255 characters")
            elif lt.lower() in seen_lessons:
                errs.append(f"{lw}: duplicate lesson title in the section (the LMS import matches lessons by title)")
            seen_lessons.add(lt.lower())
            kind = l.get("kind")
            if kind not in LESSON_KINDS:
                errs.append(f"{lw}: kind must be one of {', '.join(LESSON_KINDS)}")
            ref = l.get("ref")
            if ref is not None and not REF.match(str(ref)):
                errs.append(f"{lw}: ref must look like module.NN (e.g. core-cicd.02) or be null")
            if kind in ("reuse", "new") and not ref:
                errs.append(f"{lw}: a {kind} lesson needs a ref")
            if kind == "course" and ref:
                errs.append(f"{lw}: a course lesson has no ref")
            if kind == "recorded":
                rf = l.get("reuse_from") or {}
                if not rf.get("course") or not rf.get("title"):
                    errs.append(f"{lw}: a recorded lesson needs reuse_from.course and reuse_from.title")
            m = l.get("minutes")
            if not isinstance(m, int) or not 2 <= m <= 20:
                errs.append(f"{lw}: minutes must be a whole number from 2 to 20")
            if kind != "recorded":
                if not str(l.get("after", "")).strip():
                    errs.append(f"{lw}: 'after' (what the learner can do) is missing")
                if not isinstance(l.get("covers", []), list):
                    errs.append(f"{lw}: covers must be a list")
            if not isinstance(l.get("exam", []), list):
                errs.append(f"{lw}: exam must be a list of domain tags")
        quiz = s.get("quiz") or {}
        focus = quiz.get("focus")
        if not isinstance(focus, list) or len(focus) != 10 or not all(isinstance(f, str) and f.strip() for f in focus):
            errs.append(f"{where}: quiz.focus must list exactly 10 things the quiz checks")
        labs = s.get("labs", [])
        if not isinstance(labs, list):
            errs.append(f"{where}: labs must be a list")
            labs = []
        for ki, lab in enumerate(labs, start=1):
            kw = f"{where} lab {ki}"
            if not str(lab.get("title", "")).strip():
                errs.append(f"{kw}: title is missing")
            if not isinstance(lab.get("minutes"), int) or not 5 <= lab["minutes"] <= 180:
                errs.append(f"{kw}: minutes must be a whole number from 5 to 180")
            if "after_lesson" in lab:
                n_lessons = len(s.get("lessons", []))
                a = lab["after_lesson"]
                if isinstance(a, bool) or not isinstance(a, int) or not 1 <= a <= n_lessons:
                    errs.append(f"{kw}: after_lesson must be the number (1 to {n_lessons}) of the lesson it follows")
                elif ki > 1 and isinstance(labs[ki - 2].get("after_lesson"), int) and a < labs[ki - 2]["after_lesson"]:
                    errs.append(f"{kw}: after_lesson must not be lower than the previous lab's (labs are listed in course order)")
            if not isinstance(lab.get("steps"), list) or not lab["steps"]:
                errs.append(f"{kw}: steps must be a non-empty list")
            if not str(lab.get("done_when", "")).strip():
                errs.append(f"{kw}: done_when is missing")
            if "cleanup" not in lab:
                errs.append(f"{kw}: cleanup is missing (write \"None\" when there is nothing to remove)")
            if not re.match(r"^\d{1,3}%$", str(lab.get("ui_share", ""))):
                errs.append(f"{kw}: ui_share must look like 75%")
    try:
        keys = [r.key for r in iter_lessons(outline) if r.key]
        dup = {k for k in keys if keys.count(k) > 1}
        if dup:
            errs.append(f"lesson keys used twice: {', '.join(sorted(dup))}")
    except Exception as e:  # malformed lessons were reported above
        errs.append(f"could not derive lesson keys ({e.__class__.__name__})")
    return errs


def load_outline(slug: str) -> dict:
    p = outline_path(slug)
    if not p.exists():
        raise OutlineError(f"{p.relative_to(ROOT)} does not exist; run the outline stage first")
    outline = read_json(p)
    errs = validate_outline(outline)
    if errs:
        raise OutlineError("outline problems:\n  " + "\n  ".join(errs))
    if outline["slug"] != slug:
        raise OutlineError(f"outline slug {outline['slug']!r} does not match {slug!r}")
    return outline


def course_title(outline: dict) -> str:
    return outline.get("title", outline["slug"])


# ---------------------------------------------------------------------------------------------
# Usage and cost
# ---------------------------------------------------------------------------------------------


def call_cost(usage: dict, *, batch: bool = False) -> float:
    """USD for one call. `usage` has input, cache_write, cache_read and output token counts."""
    usd = sum(usage.get(k, 0) * PRICES[k] for k in PRICES) / 1_000_000
    return round(usd * (BATCH_DISCOUNT if batch else 1.0), 6)


def usage_from_response(u) -> dict:
    """Token counts from an SDK `usage` object (or a dict with the API's field names)."""
    get = (lambda k: u.get(k)) if isinstance(u, dict) else (lambda k: getattr(u, k, None))
    return {
        "input": int(get("input_tokens") or 0),
        "cache_write": int(get("cache_creation_input_tokens") or 0),
        "cache_read": int(get("cache_read_input_tokens") or 0),
        "output": int(get("output_tokens") or 0),
    }


class UsageLog:
    """Appends one entry per API call to curriculum/<slug>/usage.json (thread-safe)."""

    def __init__(self, slug: str):
        self.path = course_dir(slug) / "usage.json"
        self.lock = threading.Lock()

    def read(self) -> list[dict]:
        if not self.path.exists():
            return []
        data = read_json(self.path)
        return data.get("calls", []) if isinstance(data, dict) else []

    def add(self, *, item: str, usage: dict, batch: bool, model: str, stop_reason: str, request_id: str = "", at: str = "") -> dict:
        entry = {"item": item, "model": model, "batch": batch, "stop_reason": stop_reason, **usage, "usd": call_cost(usage, batch=batch)}
        if request_id:
            entry["request_id"] = request_id
        if at:
            entry["at"] = at
        with self.lock:
            calls = self.read()
            calls.append(entry)
            write_json(self.path, {"model": MODEL, "prices_usd_per_mtok": PRICES, "batch_discount": BATCH_DISCOUNT, "calls": calls})
        return entry


def totals(calls: list[dict]) -> dict:
    t = {"calls": len(calls), "input": 0, "cache_write": 0, "cache_read": 0, "output": 0, "usd": 0.0}
    for c in calls:
        for k in ("input", "cache_write", "cache_read", "output"):
            t[k] += int(c.get(k, 0))
        t["usd"] += float(c.get("usd", 0))
    t["usd"] = round(t["usd"], 4)
    return t


def estimate_tokens(text: str) -> int:
    """Rough token count for dry runs (no API call): about 3.8 characters per token for English and JSON."""
    return max(1, round(len(text) / 3.8))


def env_key_present() -> bool:
    return bool(os.environ.get("ANTHROPIC_API_KEY", "").strip())
