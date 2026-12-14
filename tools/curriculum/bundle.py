"""`build-lms-bundle <slug>`: one JSON file the LMS importer (wm-lms `import_course_outline`) reads.

It works at any stage: before content exists, lessons carry an outline summary and labs their outline steps,
so the site can show the full course as "Coming soon"; quizzes are included once they are written (a quiz
with no questions is never sent). Re-build and re-import after the content stage: the import updates in place.
"""

from __future__ import annotations

import datetime as dt
import html
import re
from pathlib import Path

from . import core
from .core import course_dir, iter_lessons, lab_path, lesson_dir, load_outline, quiz_path, read_json, write_json

BUNDLE_VERSION = 1
ENV_NAMES = {
    "github-ui": "your browser and a free GitHub account",
    "codespaces": "GitHub Codespaces (in your browser) and a free GitHub account",
    "portal": "the cloud portal in your browser, in your own free account",
    "console": "the cloud console in your browser, in your own free account",
    "cloudshell": "the cloud shell in your browser, in your own free account",
    "browser-sim": "the practice terminal on this page (nothing to install)",
    "local": "your own computer",
}


def md_to_html(md: str) -> str:
    try:
        import markdown  # noqa: PLC0415
    except ImportError as e:  # pragma: no cover - CI installs it from tools/curriculum/requirements.txt
        raise SystemExit("the Python package 'markdown' is missing: pip install -r tools/curriculum/requirements.txt") from e
    # The page shows the title already: drop the Markdown's own first-level heading.
    md = re.sub(r"\A\s*#\s+[^\n]*\n", "", md, count=1)
    # No raw HTML from generated text: escape tags outside code (markdown keeps code escaped itself).
    parts = re.split(r"(```.*?```|`[^`\n]*`)", md, flags=re.S)
    md = "".join(p if p.startswith("`") else p.replace("<", "&lt;").replace(">", "&gt;") for p in parts)
    return markdown.markdown(md, extensions=["tables", "fenced_code", "sane_lists"], output_format="html")


def _inline(text: str) -> str:
    """Plain outline text with `code` spans -> safe HTML."""
    out = []
    for i, part in enumerate(re.split(r"`([^`]*)`", text)):
        out.append(f"<code>{html.escape(part)}</code>" if i % 2 else html.escape(part))
    return "".join(out)


def lesson_summary_html(lesson: dict) -> str:
    parts = ["<p><em>The video and full notes for this lesson are on the way. Here is what it covers.</em></p>"]
    if lesson.get("after"):
        parts.append(f"<h2>What you will be able to do</h2><p>{_inline(lesson['after'])}</p>")
    if lesson.get("covers"):
        parts.append("<h2>What it covers</h2><ul>" + "".join(f"<li>{_inline(c)}</li>" for c in lesson["covers"]) + "</ul>")
    return "".join(parts)


def recorded_html(lesson: dict) -> str:
    rf = lesson["reuse_from"]
    return f"<p>This lesson is shared with the course <strong>{html.escape(rf['course'])}</strong>.</p>"


def lab_outline_html(lab: dict) -> str:
    where = ENV_NAMES.get(lab.get("env", ""), lab.get("where", ""))
    parts = [
        "<p><em>The full step-by-step guide for this lab is on the way. Here is the plan.</em></p>",
        f"<p><strong>Where:</strong> {html.escape(where)}. <strong>Time:</strong> about {lab['minutes']} minutes. "
        f"<strong>Mostly in the web UI:</strong> about {html.escape(lab.get('ui_share', ''))} of the steps.</p>",
        "<h2>Steps</h2><ol>" + "".join(f"<li>{_inline(s)}</li>" for s in lab["steps"]) + "</ol>",
        f"<h2>Check your work</h2><p>{_inline(lab.get('done_when', ''))}</p>",
        f"<h2>Clean up</h2><p>{_inline(lab.get('cleanup') or 'Nothing to clean up.')}</p>",
    ]
    return "".join(parts)


def build_bundle(slug: str) -> dict:
    outline = load_outline(slug)
    refs = iter_lessons(outline)
    by_section: dict[int, list] = {}
    counts = {"lessons": 0, "lessons_with_notes": 0, "quizzes": 0, "questions": 0, "labs": 0, "labs_full": 0}
    for r in refs:
        l = r.lesson
        entry = {"key": r.key, "ref": l.get("ref"), "title": l["title"], "minutes": l["minutes"]}
        if r.key is None:
            entry["reuse_from"] = l["reuse_from"]
            entry["html"] = recorded_html(l)
            entry["notes"] = False
        else:
            notes = lesson_dir(r.key) / "notes.md"
            if notes.exists():
                entry["html"] = md_to_html(notes.read_text(encoding="utf-8"))
                entry["notes"] = True
                counts["lessons_with_notes"] += 1
            else:
                entry["html"] = lesson_summary_html(l)
                entry["notes"] = False
        by_section.setdefault(r.section_index, []).append(entry)
        counts["lessons"] += 1
    sections = []
    for si, s in enumerate(outline["sections"], start=1):
        quiz = None
        qp = quiz_path(slug, si)
        if qp.exists():
            q = read_json(qp)
            quiz = {
                "title": q.get("title") or f"{s['title']}: Section Quiz",
                "questions": [{"prompt": x["question"], "options": x["options"], "correct": x["correct_index"], "explanation": x["explanation"]} for x in q["questions"]],
            }
            counts["quizzes"] += 1
            counts["questions"] += len(quiz["questions"])
        labs = []
        for ki, lab in enumerate(s.get("labs", []), start=1):
            lp = lab_path(slug, si, ki)
            full = lp.exists()
            labs.append({
                "key": f"{si:02d}-{ki}",
                "title": lab["title"],
                "minutes": lab["minutes"],
                "after_lesson": lab.get("after_lesson"),
                "html": md_to_html(lp.read_text(encoding="utf-8")) if full else lab_outline_html(lab),
                "full": full,
            })
            counts["labs"] += 1
            counts["labs_full"] += int(full)
        sections.append({"title": s["title"], "lessons": by_section.get(si, []), "quiz": quiz, "labs": labs})
    return {
        "version": BUNDLE_VERSION,
        "slug": slug,
        "title": outline["title"],
        "subtitle": outline.get("subtitle", ""),
        "page": outline.get("page") or {},
        "exam": outline.get("exam"),
        "sections": sections,
        "counts": counts,
        "built": dt.date.today().isoformat(),
    }


def write_bundle(slug: str, out: Path | None = None, log=print) -> Path:
    bundle = build_bundle(slug)
    out = Path(out) if out else core.OUTLINES / f"{slug}.json"
    write_json(out, bundle)
    c = bundle["counts"]
    log(f"wrote {out}: {len(bundle['sections'])} sections, {c['lessons']} lessons ({c['lessons_with_notes']} with notes), "
        f"{c['quizzes']} quizzes ({c['questions']} questions), {c['labs']} labs ({c['labs_full']} full guides)")
    return out
