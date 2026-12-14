"""JSON schemas sent as `output_config.format` (structured outputs) and the checks run on what comes back.

Structured outputs guarantee the shape; the checks here cover what a schema can't say (exactly ten questions,
four different options, a balanced answer key, and so on). Every optional field is a required string that may
be empty, which keeps the schemas simple; `strip_empty` removes the empty ones afterwards.
"""

from __future__ import annotations

import random
import re

S = {"type": "string"}
SA = {"type": "array", "items": S}
I = {"type": "integer"}


def obj(props: dict) -> dict:
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


LESSON_SCHEMA = obj({
    "ref": S,
    "kind": {"type": "string", "enum": ["reuse", "new", "course", "recorded"]},
    "title": S,
    "minutes": I,
    "after": S,
    "covers": SA,
    "show": S,
    "analogy": S,
    "exam": SA,
    "reuse_course": S,
    "reuse_title": S,
})

LAB_SCHEMA = obj({
    "title": S,
    "env": {"type": "string", "enum": ["github-ui", "codespaces", "portal", "console", "cloudshell", "browser-sim", "local"]},
    "where": S,
    "ui_share": S,
    "minutes": I,
    "after_lesson": I,
    "steps": SA,
    "done_when": S,
    "cleanup": S,
})

OUTLINE_SCHEMA = obj({
    "title": S,
    "subtitle": S,
    "level": S,
    "project": S,
    "prerequisites": SA,
    "exam_code": S,
    "exam_domains": {"type": "array", "items": obj({"tag": S, "name": S, "weight": S})},
    "page": obj({
        "description": S,
        "highlights": SA,
        "who_this_is_for": SA,
        "prerequisites": SA,
        "learning_outcomes": SA,
        "seo_title": S,
        "seo_description": S,
        "tools": SA,
    }),
    "sections": {"type": "array", "items": obj({
        "title": S,
        "lessons": {"type": "array", "items": LESSON_SCHEMA},
        "quiz_focus": SA,
        "labs": {"type": "array", "items": LAB_SCHEMA},
    })},
    "notes": SA,
})

QUIZ_SCHEMA = obj({
    "questions": {"type": "array", "items": obj({
        "question": S,
        "options": SA,
        "correct_index": I,
        "explanation": S,
    })},
})

CUE = obj({"line": S, "keyword": S, "action": {"type": "string", "enum": ["show", "highlight", "answer"]}, "item": I})
SCENE = obj({
    "id": S,
    "template": {"type": "string", "enum": ["title", "bullets", "diagram", "code", "compare", "quiz", "recap", "outro"]},
    "title": S,
    "items": SA,
    "answer": S,
    "code": S,
    "language": S,
    "cues": {"type": "array", "items": CUE},
})
LINE = obj({"id": S, "scene": S, "emo": {"type": "string", "enum": ["warm", "calm"]}, "text": S, "cap": S, "say": S})

LESSON_CONTENT_SCHEMA = obj({
    "notes_md": S,
    "script": obj({"id": S, "title": S, "subtitle": S, "lines": {"type": "array", "items": LINE}}),
    "scenes": {"type": "array", "items": SCENE},
    "youtube": obj({"summary": S, "hashtags": SA, "tags": SA}),
})


def strip_empty(value):
    """Drops "" strings, empty lists that are optional, and cue `item` values below 0 (the schema's "not set")."""
    if isinstance(value, dict):
        out = {}
        for k, v in value.items():
            if v == "" or (k == "item" and isinstance(v, int) and v < 0):
                continue
            out[k] = strip_empty(v)
        return out
    if isinstance(value, list):
        return [strip_empty(v) for v in value]
    return value


# ---------------------------------------------------------------------------------------------
# Quiz checks
# ---------------------------------------------------------------------------------------------

BANNED_OPTIONS = re.compile(r"^(all|none|both) of the (above|options)|^(a|b|c|d) and (a|b|c|d)$", re.I)
LETTER_REF = re.compile(r"\b(?i:option|answer)\s+[A-D]\b")


def quiz_problems(questions: list[dict]) -> list[str]:
    """What is wrong with a section quiz (empty list: good). Positions are fixed by `rebalance` afterwards, so
    they are not checked here; the 'longest option is right' pattern is."""
    errs: list[str] = []
    if len(questions) != 10:
        errs.append(f"expected 10 questions, got {len(questions)}")
    seen = set()
    longest_right = 0
    for i, q in enumerate(questions, start=1):
        opts = q.get("options") or []
        text = str(q.get("question", "")).strip()
        if not text:
            errs.append(f"question {i}: empty question")
        if text.lower() in seen:
            errs.append(f"question {i}: repeats an earlier question")
        seen.add(text.lower())
        if len(opts) != 4:
            errs.append(f"question {i}: needs exactly 4 options")
            continue
        if len({o.strip().lower() for o in opts}) != 4 or any(not o.strip() for o in opts):
            errs.append(f"question {i}: options must be 4 different, non-empty answers")
        if any(BANNED_OPTIONS.search(o.strip()) for o in opts):
            errs.append(f"question {i}: no 'all/none of the above' or combined options")
        ci = q.get("correct_index")
        if not isinstance(ci, int) or not 0 <= ci <= 3:
            errs.append(f"question {i}: correct_index must be 0 to 3")
            continue
        if not str(q.get("explanation", "")).strip():
            errs.append(f"question {i}: explanation is missing")
        if LETTER_REF.search(str(q.get("explanation", ""))) or LETTER_REF.search(text):
            errs.append(f"question {i}: don't refer to options by letter (the options are shuffled)")
        if "!" in text + str(q.get("explanation", "")) + "".join(opts):
            errs.append(f"question {i}: no exclamation marks")
        lens = [len(o) for o in opts]
        if lens[ci] == max(lens) and lens.count(max(lens)) == 1 and lens[ci] > 1.25 * sorted(lens)[-2]:
            longest_right += 1
    if longest_right > 3:
        errs.append(f"the right answer is clearly the longest option in {longest_right} questions; make the wrong options as specific as the right one")
    return errs


def rebalance(questions: list[dict], seed: str) -> list[dict]:
    """Moves each right answer to a planned position so A-D are used evenly (2-3 times each in 10 questions).
    Deterministic per seed, so re-running gives the same quiz."""
    rnd = random.Random(seed)
    n = len(questions)
    targets = [i % 4 for i in range(n)]
    rnd.shuffle(targets)
    out = []
    for q, t in zip(questions, targets):
        opts = list(q["options"])
        right = opts.pop(q["correct_index"])
        rnd.shuffle(opts)
        opts.insert(t, right)
        out.append({**q, "options": opts, "correct_index": t})
    return out


def position_counts(questions: list[dict]) -> list[int]:
    counts = [0, 0, 0, 0]
    for q in questions:
        counts[q["correct_index"]] += 1
    return counts
