"""Turns the model's lesson answer into a renderer job file, checks it, and retargets it to another course.

The model writes only the teaching parts (script lines, scenes, a YouTube summary and tags). The fixed fields
(lesson_id placeholder, course fields, brand, voice, YouTube title and description) are filled in here, so they
are always right and can be rewritten for every course that reuses a shared lesson.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

from .core import BRAND, VOICE, OutlineError, course_url, placeholder_id, renderer_dir
from .schemas import strip_empty

YT_TITLE_MAX = 100
YT_TAGS_MAX = 500
BANNED_PHRASES = re.compile(
    r"\b(in this course|in this video|in this lesson we|welcome to|previous lesson|next lesson|"
    r"(lesson|module|section|chapter|part) (\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b|"
    r"smash that|subscribe|game-changer|super easy)",
    re.I,
)


def youtube_title(lesson_title: str, course_title: str) -> str:
    full = f"{lesson_title} | {course_title}"
    if len(full) <= YT_TITLE_MAX:
        return full
    if len(lesson_title) <= YT_TITLE_MAX:
        return lesson_title
    return lesson_title[: YT_TITLE_MAX].rsplit(" ", 1)[0].rstrip(":,;")


def _hashtag(word: str) -> str:
    return "#" + re.sub(r"[^A-Za-z0-9]", "", word.lstrip("#"))


def youtube_block(summary: str, hashtags: list[str], tags: list[str], *, lesson_title: str, course_title: str, slug: str) -> dict:
    tags_clean = []
    for t in tags:
        t = re.sub(r"[<>,]", " ", str(t)).strip()
        t = re.sub(r"\s+", " ", t)
        if t and t.lower() not in {x.lower() for x in tags_clean} and t.lower() != BRAND.lower():
            tags_clean.append(t)
    tags_clean = tags_clean[:11] + [BRAND]

    def tag_len(ts):
        return sum(len(t) + (2 if " " in t else 0) for t in ts) + max(0, len(ts) - 1)

    while tag_len(tags_clean) > YT_TAGS_MAX and len(tags_clean) > 2:
        tags_clean.pop(-2)
    marks = [_hashtag(h) for h in hashtags[:3] if _hashtag(h) != "#"] + ["#WebMagicInformatica"]
    desc = (
        f"{summary.strip()}\n\nFull course on {BRAND}: {course_url(slug)}\n\nBrand: {BRAND}\n\n"
        + " ".join(dict.fromkeys(marks))
    )
    desc = desc.replace("<", "").replace(">", "")
    return {"title": youtube_title(lesson_title, course_title).replace("<", "").replace(">", ""), "description": desc[:4900], "tags": tags_clean}


def assemble_job(content: dict, *, key: str, lesson_title: str, slug: str, course_title: str) -> dict:
    script = strip_empty(content["script"])
    script["title"] = lesson_title
    scenes = []
    for sc in strip_empty(content["scenes"]):
        sc.setdefault("items", [])
        sc.setdefault("cues", [])
        if sc.get("template") in ("title", "outro"):
            sc["cues"] = []
        scenes.append(sc)
    yt = content["youtube"]
    return {
        "lesson_id": placeholder_id(key),
        "course_slug": slug,
        "course_url": course_url(slug),
        "lesson_title": lesson_title,
        "course_title": course_title,
        "brand": BRAND,
        "voice": VOICE,
        "youtube": youtube_block(yt.get("summary", ""), yt.get("hashtags", []), yt.get("tags", []), lesson_title=lesson_title, course_title=course_title, slug=slug),
        "script": script,
        "scene_plan": {"scenes": scenes},
    }


def retarget(job: dict, meta: dict, *, slug: str, course_title: str, lesson_id: str, lesson_title: str | None = None) -> dict:
    """The same lesson for another course (or its real LMS lesson id): course fields and YouTube text follow."""
    out = json.loads(json.dumps(job))
    title = lesson_title or out["lesson_title"]
    out.update({"lesson_id": lesson_id, "course_slug": slug, "course_url": course_url(slug), "course_title": course_title, "lesson_title": title})
    out["script"]["title"] = title
    yt = meta.get("youtube_source") or {}
    out["youtube"] = youtube_block(
        yt.get("summary") or job["youtube"]["description"].split("\n\n")[0],
        yt.get("hashtags", []),
        yt.get("tags") or job["youtube"]["tags"],
        lesson_title=title,
        course_title=course_title,
        slug=slug,
    )
    return out


# ---------------------------------------------------------------------------------------------
# Checks
# ---------------------------------------------------------------------------------------------


def validate_with_renderer(job: dict) -> list[str]:
    """Runs `node src/cli.js validate-jobs --strict` on the job (copied to a temp `_check` folder so the file name
    and folder rules pass). Returns the validator's error and warning lines; empty means ok."""
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp) / "_check"
        folder.mkdir()
        f = folder / f"001-{job['lesson_id']}.json"
        f.write_text(json.dumps(job, ensure_ascii=False, indent=2), encoding="utf-8")
        try:
            renderer_dir()
        except OutlineError as e:
            return [str(e)]
        try:
            # the renderer is another repository's code: it never sees the API key
            env = {k: v for k, v in os.environ.items() if k != "ANTHROPIC_API_KEY"}
            res = subprocess.run(["node", "src/cli.js", "validate-jobs", "--strict", str(f)], cwd=renderer_dir(), capture_output=True, text=True, timeout=120, env=env)
        except FileNotFoundError:
            return ["node is not installed: cannot run validate-jobs"]
        lines = [l.strip() for l in res.stdout.splitlines() if l.strip().startswith(("error:", "warning:"))]
        if res.returncode != 0 and not lines:
            lines = [f"validate-jobs failed: {(res.stderr or res.stdout).strip()[:300]}"]
        return lines


def _strip_code(md: str) -> str:
    md = re.sub(r"```.*?```", " ", md, flags=re.S)
    return re.sub(r"`[^`]*`", " ", md)


def style_problems(job: dict, notes_md: str, lesson_title: str) -> list[str]:
    errs = []
    spoken = " ".join(l.get("text", "") for l in job["script"]["lines"])
    screen = json.dumps(job["scene_plan"], ensure_ascii=False)
    words = len(spoken.split())
    if words < 550:
        errs.append(f"narration is {words} words; write 650 to 1,000")
    if words > 1200:
        errs.append(f"narration is {words} words; keep it under 1,100")
    for name, text in (("narration", spoken), ("screen text", screen), ("YouTube text", json.dumps(job["youtube"])), ("notes", _strip_code(notes_md))):
        if "!" in re.sub(r"!=|!\[", "", text):
            errs.append(f"{name}: no exclamation marks")
        m = BANNED_PHRASES.search(text)
        if m and name != "YouTube text":
            errs.append(f"{name}: avoid the phrase \"{m.group(0)}\" (reusable wording, no numbering, no hype)")
    first = notes_md.strip().splitlines()[0] if notes_md.strip() else ""
    if first.strip() != f"# {lesson_title}":
        errs.append("notes must start with '# <exact lesson title>'")
    nw = len(_strip_code(notes_md).split())
    if nw < 600:
        errs.append(f"notes are {nw} words; write 700 to 1,100")
    if nw > 1500:
        errs.append(f"notes are {nw} words; keep them under 1,100")
    return errs


def lab_problems(md: str, title: str) -> list[str]:
    errs = []
    if not md.strip().startswith(f"# {title}"):
        errs.append("the lab must start with '# <exact lab title>'")
    if not re.search(r"(?im)^#+\s*clean[ -]?up|\*\*clean[ -]?up\*\*", md):
        errs.append("the lab needs a Clean up part")
    if not re.search(r"(?im)check your work", md):
        errs.append("the lab needs a Check your work part")
    if "!" in re.sub(r"!=|!\[", "", _strip_code(md)):
        errs.append("no exclamation marks")
    return errs
