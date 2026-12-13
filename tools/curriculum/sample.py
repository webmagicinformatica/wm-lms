"""Converts an approved sample outline (Markdown, the format of curriculum/_inputs/SAMPLE-*.md) into outline.json.

Used for the pilot course, whose outline the owner approved as a document: no API call is needed. The result is
also the golden example the outline prompt shows the model for every other course.

Format it reads (see the sample):
  ## Section N. <title> (x lessons, y min)
  1. **REUSE core-cicd.01: <title>** (5 min)                 shared library lesson, already planned
  4. **NEW gh-actions.01: <title>** (6 min). Exam: D1, D2.  new shared domain lesson
  1. **COURSE: <title>** (3 min)                            this course only
  1. **REUSE <published-course>: <title>** (already recorded)
     - **After it:** / **Covers:** / **Show:** / **Analogy:** sub-bullets
  **Quiz (10 questions):** then a numbered list (or one line for a mixed quiz)
  **Lab N: <title>** (<where> NN%, ..., NN min) then numbered steps and - **Done when:** / - **Clean-up:**
"""

from __future__ import annotations

import re

from .core import read_json

SECTION = re.compile(r"^##\s+Section\s+\d+\.\s+(?P<title>.+?)\s*\((?P<meta>[^)]*)\)\s*$")
LESSON = re.compile(r"^(?P<n>\d+)\.\s+\*\*(?P<head>(?:\\\*|[^*])+)\*\*\s*(?P<rest>.*)$")
SUB = re.compile(r"^\s+-\s+\*\*(?P<label>[^*]+?):\*\*\s*(?P<text>.*)$")
LAB = re.compile(r"^\*\*(?P<title>(?:Capstone lab|Lab \d+):[^*]+)\*\*\s*\((?P<meta>.*)\)\s*$")
QUIZ = re.compile(r"^\*\*Quiz \(10 questions\):\*\*\s*(?P<inline>.*)$")
NUM = re.compile(r"^(?P<n>\d+)\.\s+(?P<text>.+)$")
BULLET = re.compile(r"^-\s+(?P<text>.+)$")
LABELLED = re.compile(r"^-\s+\*\*(?P<label>[^*]+?):\*\*\s*(?P<text>.*)$")
EXAM_ROW = re.compile(r"^\|\s*(?P<tag>D\d)\s*\|\s*(?P<name>[^|]+?)\s*\|\s*(?P<weight>[^|]+?)\s*\|$")


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _lab_env(where: str) -> str:
    w = where.lower()
    if "azure portal" in w:
        return "portal"
    if "codespaces" in w:
        return "codespaces"
    return "github-ui"


def _parse_lab_meta(meta: str) -> dict:
    pct = re.findall(r"(\d{1,3})%", meta)
    mins = re.findall(r"(\d+)\s*min", meta)
    where = meta.split(",")[0]
    return {
        "env": _lab_env(meta),
        "where": _clean(re.sub(r"\s*\d{1,3}%.*$", "", where)) or "GitHub web UI",
        "ui_share": f"{pct[0]}%" if pct else "75%",
        "minutes": int(mins[-1]) if mins else 30,
        "setup": _clean(meta),
    }


def _lab_title(raw: str) -> str:
    title = re.sub(r"^(?:Capstone lab|Lab \d+):\s*", "", raw).strip()
    return f"Lab: {title}" if not raw.startswith("Capstone") else f"Capstone lab: {title}"


def parse_sample(md: str, *, slug: str, title: str, library: dict | None = None, published: dict | None = None) -> dict:
    """Returns the outline dict. `library` is library.json; `published` maps a published course slug to its
    lesson titles (used to find the exact title of an already-recorded lesson)."""
    lib = {l["id"]: l for m in (library or {}).get("modules", []) for l in m["lessons"]}
    published = published or {}
    outline: dict = {"slug": slug, "title": title, "sections": [], "exam": None, "notes": []}

    lines = md.splitlines()
    head = []
    for line in lines:
        if line.startswith("## Section"):
            break
        head.append(line)
    head_text = "\n".join(head)
    m = re.search(r"\*\*Level:\*\*\s*([^.]+)\.", head_text)
    outline["level"] = _clean(m.group(1)) if m else "beginner"
    m = re.search(r"\*\*Prerequisite:\*\*\s*(.+?)(?:\n|$)", head_text)
    outline["prerequisite_text"] = _clean(m.group(1)) if m else ""
    m = re.search(r"official (GH-\d+|[A-Z]{2,4}-?\d{2,4}[A-Z\d-]*) domain", head_text)
    domains = []
    for line in head:
        r = EXAM_ROW.match(line.strip())
        if r:
            domains.append({"tag": r.group("tag"), "name": _clean(r.group("name")), "weight": _clean(r.group("weight")).replace("–", "-")})
    if domains:
        code = m.group(1) if m else ""
        outline["exam"] = {"code": code, "domains": domains}
    m = re.search(r"\*\*Size:\*\*\s*(.+?)\n", head_text)
    if m:
        outline["size"] = _clean(m.group(1))

    section = None
    lesson = None
    lab = None
    mode = None  # "lessons" | "quiz" | "lab" | "tail"
    for raw in lines:
        line = raw.rstrip()
        if line.startswith("## ") and not line.startswith("## Section"):
            mode = "tail" if section else None
            section = lesson = lab = None
            if line.startswith("## Notes"):
                mode = "notes"
            continue
        sm = SECTION.match(line)
        if sm:
            section = {"title": _clean(sm.group("title")), "lessons": [], "quiz": {"focus": []}, "labs": []}
            outline["sections"].append(section)
            lesson = lab = None
            mode = "lessons"
            continue
        if mode == "notes":
            b = BULLET.match(line.strip())
            if b and not line.startswith("  "):
                outline["notes"].append(_clean(re.sub(r"\*\*", "", b.group("text"))))
            elif b and outline["notes"]:
                outline["notes"][-1] += " " + _clean(re.sub(r"\*\*", "", b.group("text")))
            continue
        if section is None:
            continue
        qm = QUIZ.match(line)
        if qm:
            mode = "quiz"
            inline = qm.group("inline").strip()
            if inline:
                section["quiz"]["inline"] = _clean(inline)
            continue
        lm = LAB.match(line)
        if lm:
            mode = "lab"
            meta = _parse_lab_meta(lm.group("meta"))
            lab = {"title": _lab_title(lm.group("title").strip()), **meta, "steps": [], "done_when": "", "cleanup": "None", "notes": []}
            section["labs"].append(lab)
            continue
        if mode == "lessons":
            m = LESSON.match(line)
            if m:
                lesson = _parse_lesson(m.group("head"), m.group("rest"), lib, published)
                section["lessons"].append(lesson)
                continue
            s = SUB.match(raw)
            if s and lesson is not None:
                _add_sub(lesson, s.group("label"), s.group("text"))
            continue
        if mode == "quiz":
            n = NUM.match(line)
            if n:
                section["quiz"]["focus"].append(_clean(n.group("text")).rstrip("."))
            continue
        if mode == "lab" and lab is not None:
            lb = LABELLED.match(line.strip())
            if lb:
                label = lb.group("label").lower()
                text = _clean(lb.group("text"))
                if label.startswith("done when"):
                    lab["done_when"] = text
                elif label.startswith("clean"):
                    lab["cleanup"] = text
                else:
                    lab["notes"].append(f"{lb.group('label')}: {text}")
                continue
            n = NUM.match(line)
            if n:
                lab["steps"].append(_clean(n.group("text")))
                continue
            b = BULLET.match(line.strip())
            if b:
                text = _clean(b.group("text"))
                # labs written as bullets (no numbered steps) become steps; trailing remarks become notes
                if lab["done_when"]:
                    lab["notes"].append(text)
                else:
                    lab["steps"].append(text)
    for s in outline["sections"]:
        _finish_quiz(s)
        for lab in s["labs"]:
            if not lab["notes"]:
                del lab["notes"]
    if not outline["notes"]:
        del outline["notes"]
    return outline


def _parse_lesson(head: str, rest: str, lib: dict, published: dict) -> dict:
    head = head.replace("\\*", "*").strip()
    minutes = re.search(r"\((\d+)\s*min\)", rest)
    exam = re.search(r"Exam:\s*([D\d,\s]+)", rest)
    lesson: dict = {
        "ref": None,
        "kind": "course",
        "title": head,
        "minutes": int(minutes.group(1)) if minutes else 6,
        "after": "",
        "covers": [],
        "show": "",
        "exam": [t.strip() for t in exam.group(1).split(",") if t.strip()] if exam else [],
    }
    tail = re.sub(r"^\s*\((?:about\s*)?\d+\s*min\)\.?\s*", "", rest).strip()
    if tail and not tail.startswith("Exam:"):
        lesson["covers"] = [_clean(tail).rstrip(".")]
    m = re.match(r"^(REUSE|NEW|COURSE)\s*([a-z0-9.-]*)\s*:\s*(.+)$", head)
    if not m:
        return lesson
    kind, ident, title = m.group(1), m.group(2), m.group(3).strip()
    lesson["title"] = title
    if kind == "COURSE":
        return lesson
    if re.match(r"^[a-z0-9-]+\.\d{2,3}$", ident):
        lesson["ref"] = ident
        lesson["kind"] = "reuse" if kind == "REUSE" else "new"
        if ident in lib:
            lesson["title"] = lib[ident]["title"]
            lesson["after"] = lib[ident].get("summary", "")
            lesson["minutes"] = lib[ident].get("minutes", lesson["minutes"]) if not minutes else lesson["minutes"]
        return lesson
    # REUSE <published course slug>: an already-recorded lesson in a published course
    lesson["kind"] = "recorded"
    exact = next((t for t in published.get(ident, {}).get("lessons", []) if t["title"].lower().startswith(title.lower())), None)
    lesson["reuse_from"] = {"course": ident, "title": exact["title"] if exact else title}
    if exact and exact.get("minutes"):
        lesson["minutes"] = exact["minutes"]
    lesson["title"] = exact["title"] if exact else title
    del lesson["covers"], lesson["show"]
    lesson["after"] = ""
    return lesson


def _add_sub(lesson: dict, label: str, text: str) -> None:
    label = label.strip().lower()
    text = _clean(text)
    if label.startswith("after"):
        lesson["after"] = _can_do(text)
    elif label.startswith("covers"):
        lesson["covers"] = [c.strip().rstrip(".") for c in re.split(r";\s+(?![^(]*\))", text) if c.strip()]
    elif label.startswith("show"):
        lesson["show"] = text
    elif label.startswith("analogy"):
        lesson["analogy"] = text
    else:
        lesson.setdefault("notes", []).append(f"{label}: {text}")


def _can_do(text: str) -> str:
    """'the learner can map a YAML file to ...' -> 'Map a YAML file to ...'"""
    t = re.sub(r"^the learner (can )?", "", text.strip())
    return (t[:1].upper() + t[1:]) if t else t


def _finish_quiz(section: dict) -> None:
    q = section["quiz"]
    inline = q.pop("inline", "")
    if len(q["focus"]) == 10:
        return
    if inline and not q["focus"]:
        # "mixed questions across the course, scenario style": spread over the course's ten big ideas
        q["mixed"] = True
        q["focus"] = [f"{inline.rstrip('.')} ({i})" for i in range(1, 11)]


def published_titles(dump: dict) -> dict:
    """{'lessons': [{'title', 'minutes', 'section'}]} from a catalog API dump of a published course."""
    out = []
    for s in dump.get("sections", []):
        for l in s.get("lessons", []):
            out.append({"title": l["title"], "minutes": max(1, round((l.get("duration_seconds") or 0) / 60)) or None, "section": s["title"]})
    return {"title": dump.get("title"), "lessons": out}


def load_published(path) -> dict:
    try:
        return read_json(path)
    except FileNotFoundError:
        return {}
