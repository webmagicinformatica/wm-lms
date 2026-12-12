"""The shapes every AI reply must have. A reply that doesn't parse or
validate raises StepError with a short reason; the worker retries the step
(up to 3 attempts) and then shows the reason on the item."""

import json
import re
from typing import Literal

from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator

SCENE_TEMPLATES = ("title", "bullets", "diagram", "code", "compare", "quiz", "recap", "outro")


class StepError(Exception):
    """A readable reason a step's output was unusable."""


def extract_json(text: str) -> dict:
    """The JSON object in a reply (tolerates ``` fences and stray prose)."""
    text = (text or "").strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise StepError("The AI reply had no JSON object.")
    try:
        data = json.loads(text[start : end + 1])
    except json.JSONDecodeError as exc:
        raise StepError(f"The AI reply was not valid JSON ({exc.msg} at character {exc.pos}).") from exc
    if not isinstance(data, dict):
        raise StepError("The AI reply was not a JSON object.")
    return data


def _short(exc: ValidationError) -> str:
    parts = []
    for err in exc.errors()[:3]:
        where = ".".join(str(p) for p in err.get("loc", ())) or "reply"
        parts.append(f"{where}: {err.get('msg')}")
    more = f" (+{exc.error_count() - 3} more)" if exc.error_count() > 3 else ""
    return "; ".join(parts) + more


def parse(model: type[BaseModel], text_or_data: str | dict, what: str):
    data = extract_json(text_or_data) if isinstance(text_or_data, str) else text_or_data
    try:
        return model.model_validate(data)
    except ValidationError as exc:
        raise StepError(f"The {what} didn't have the expected shape: {_short(exc)}") from exc


def _clean_list(v) -> list[str]:
    if v is None:
        return []
    if isinstance(v, str):
        v = [v]
    return [str(x).strip() for x in v if str(x).strip()]


# --- Outline ---


class OutlineItem(BaseModel):
    kind: Literal["lesson", "lab"]
    title: str = Field(min_length=1, max_length=200)
    goals: list[str] = []
    minutes: int = Field(default=8, ge=1, le=120)

    _goals = field_validator("goals", mode="before")(_clean_list)


class OutlineSection(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    items: list[OutlineItem] = Field(min_length=1, max_length=40)


class Outline(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    subtitle: str = Field(default="", max_length=300)
    description: str = Field(default="", max_length=5000)
    who_this_is_for: list[str] = []
    prerequisites: list[str] = []
    learning_outcomes: list[str] = []
    sections: list[OutlineSection] = Field(min_length=1, max_length=30)

    _lists = field_validator("who_this_is_for", "prerequisites", "learning_outcomes", mode="before")(_clean_list)

    @model_validator(mode="after")
    def not_too_big(self) -> "Outline":
        if sum(len(s.items) for s in self.sections) > 120:
            raise ValueError("an outline can have at most 120 lessons and labs")
        return self


# --- Lesson script (shared with the renderer: docs/course-studio.md) ---


class ScriptLine(BaseModel):
    id: str = Field(min_length=1, max_length=40)
    scene: str = Field(min_length=1, max_length=40)
    emo: str = Field(default="calm", max_length=30)
    text: str = Field(min_length=1, max_length=1200)
    cap: str | None = Field(default=None, max_length=1200)
    say: str | None = Field(default=None, max_length=1200)
    pre: float | None = Field(default=None, ge=0, le=10)
    post: float | None = Field(default=None, ge=0, le=10)


class Script(BaseModel):
    id: str = Field(default="lesson", max_length=80)
    title: str = Field(min_length=1, max_length=255)
    subtitle: str = Field(default="", max_length=300)
    lines: list[ScriptLine] = Field(min_length=4, max_length=400)

    @model_validator(mode="after")
    def unique_ids(self) -> "Script":
        ids = [line.id for line in self.lines]
        if len(ids) != len(set(ids)):
            raise ValueError("line ids must be unique")
        return self

    def word_count(self) -> int:
        return sum(len(line.text.split()) for line in self.lines)


class ReviewedScript(BaseModel):
    script: Script
    notes: str = ""

    @field_validator("notes", mode="before")
    @classmethod
    def join_notes(cls, v) -> str:
        return "\n".join(f"- {x}" for x in _clean_list(v)) if isinstance(v, list) else (v or "")


# --- Scene plan ---


class Cue(BaseModel):
    line: str = Field(min_length=1)
    keyword: str = Field(min_length=1, max_length=120)
    action: str = Field(default="show", max_length=40)


class Scene(BaseModel):
    id: str = Field(min_length=1, max_length=40)
    template: str
    title: str | None = Field(default=None, max_length=200)
    items: list | None = None
    code: str | None = Field(default=None, max_length=6000)
    language: str | None = Field(default=None, max_length=40)
    answer: int | str | None = None
    cues: list[Cue] = []

    @field_validator("template", mode="before")
    @classmethod
    def known_template(cls, v) -> str:
        # The renderer falls back to bullets too; normalise here so the
        # admin sees what will actually be drawn.
        v = str(v or "").strip().lower()
        return v if v in SCENE_TEMPLATES else "bullets"


class ScenePlan(BaseModel):
    scenes: list[Scene] = Field(min_length=1, max_length=120)


CUE_ACTIONS = {"show", "highlight", "answer"}


def _item_text(item) -> str:
    """Renderer items are plain strings. Models sometimes send objects
    (diagram {"label", "to"}, compare {"heading", "points"}); flatten them
    into the renderer's string forms ("A -> B", "Left | Right")."""
    if isinstance(item, str):
        return item.strip()
    if isinstance(item, dict):
        label = str(item.get("label") or item.get("title") or item.get("heading") or item.get("text") or "").strip()
        to = item.get("to")
        if label and to:
            targets = to if isinstance(to, list) else [to]
            return " ; ".join(f"{label} -> {str(t).strip()}" for t in targets if str(t).strip()) or label
        points = item.get("points")
        if label and isinstance(points, list):
            return label + ": " + ", ".join(str(p) for p in points)
        return label
    return str(item).strip()


def normalise_scene(scene: "Scene") -> "Scene":
    items: list[str] = []
    for raw in scene.items or []:
        text = _item_text(raw)
        # one object can stand for several flows ("A -> B ; A -> C")
        items.extend(t.strip() for t in text.split(" ; ") if t.strip()) if " -> " in text else items.append(text)
    if scene.template == "compare" and items and not any("|" in i for i in items):
        cols = [i for i in (scene.items or []) if isinstance(i, dict)]
        if len(cols) == 2:
            left, right = (c.get("points") or [] for c in cols)
            heads = [str(c.get("heading") or c.get("title") or "").strip() for c in cols]
            items = [f"{heads[0]} | {heads[1]}"] + [f"{a} | {b}" for a, b in zip(left, right)]
    scene.items = [i for i in items if i][:8] or None
    for cue in scene.cues:
        if cue.action not in CUE_ACTIONS:
            cue.action = "show"
    return scene


def check_scene_plan(plan: ScenePlan, script: Script) -> ScenePlan:
    """Cross-checks against the script: every scene a line uses exists, and
    each cue points at a real line whose text contains its keyword. A few
    bad cues are dropped; mostly-bad cues fail the step."""
    plan.scenes = [normalise_scene(s) for s in plan.scenes]
    # Keep scenes in the order the narration reaches them.
    first_use = {sid: i for i, sid in enumerate(dict.fromkeys(line.scene for line in script.lines))}
    plan.scenes.sort(key=lambda s: first_use.get(s.id, len(first_use)))
    scene_ids = {s.id for s in plan.scenes}
    missing = sorted({line.scene for line in script.lines} - scene_ids)
    if missing:
        raise StepError(f"The scene plan is missing scenes used by the script: {', '.join(missing[:5])}.")
    text = {line.id: line.text.lower() for line in script.lines}
    total = bad = 0
    for scene in plan.scenes:
        keep = []
        for cue in scene.cues:
            total += 1
            if cue.line in text and cue.keyword.strip().lower() in text[cue.line]:
                keep.append(cue)
            else:
                bad += 1
        scene.cues = keep
    if total and bad * 2 > total:
        raise StepError(f"{bad} of {total} scene cues point at a missing line or a keyword not in that line.")
    return plan


# --- Quiz ---


class QuizItem(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)
    options: list[str] = Field(min_length=3, max_length=6)
    correct_index: int = Field(ge=0)
    explanation: str = Field(default="", max_length=2000)

    _opts = field_validator("options", mode="before")(_clean_list)

    @model_validator(mode="after")
    def index_in_range(self) -> "QuizItem":
        if self.correct_index >= len(self.options):
            raise ValueError("correct_index is outside the options")
        if len({o.lower() for o in self.options}) != len(self.options):
            raise ValueError("options must be different")
        return self


class QuizOut(BaseModel):
    questions: list[QuizItem] = Field(min_length=4, max_length=6)

    def stored(self) -> dict:
        """As kept on the item: QuizQuestion rows' own shape (type MCQ)."""
        return {
            "questions": [
                {
                    "type": "MCQ",
                    "prompt": q.prompt,
                    "data": {"options": q.options, "correct_index": q.correct_index},
                    "explanation": q.explanation,
                }
                for q in self.questions
            ]
        }


# --- Lab review ---


class ReviewedLab(BaseModel):
    lab_md: str = Field(min_length=200)
    notes: str = ""

    @field_validator("notes", mode="before")
    @classmethod
    def join_notes(cls, v) -> str:
        return "\n".join(f"- {x}" for x in _clean_list(v)) if isinstance(v, list) else (v or "")


def check_markdown(text: str, what: str, min_chars: int = 300) -> str:
    """Plain Markdown replies (reading notes, lab guide): strip fences, make
    sure there's real content with headings."""
    md = (text or "").strip()
    md = re.sub(r"^```(?:markdown|md)?\s*|\s*```$", "", md).strip()
    if len(md) < min_chars:
        raise StepError(f"The {what} was too short ({len(md)} characters).")
    if "#" not in md:
        raise StepError(f"The {what} had no headings.")
    return md
