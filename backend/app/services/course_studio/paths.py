"""AI for learning paths and certification tracks (Phase 8c,
docs/course-studio.md "Paths and certifications (8c)").

- Proposals: build (a new path or certification from a goal), improve (an
  existing one) and domains (a certification's exam domain map). The worker
  runs one queued proposal at a time: one main-model call through
  `studio_call`, so the studio's spend stops and usage log apply.
- Course matching: the prompt lists every published or coming-soon course
  (plus the target's own courses); any course or lesson id in the reply that
  isn't in that list is dropped, so the model can never invent a course.
- Apply / discard: nothing touches a path or certification until the admin
  applies a ready proposal, and then only the kept parts.
- Missing courses: "Create with AI" starts a normal course job linked to the
  path (job.link); approving that job adds the new draft course to it.
"""

import copy
import json
import logging
import re
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from pydantic import BaseModel, Field, ValidationError, field_validator
from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.certification import (
    Certification,
    CertificationCourse,
    CertificationStatus,
)
from app.models.course import Course, CourseStatus, Section, SectionLesson
from app.models.course_studio import AIUsageLog, CourseGenJob, CourseStudioSettings
from app.models.learning_path import (
    LearningPath,
    LearningPathCourse,
    LearningPathKind,
    LearningPathStatus,
)
from app.models.path_ai import AIPathProposal
from app.models.user import User
from app.services.ai_providers import AIProviderError
from app.services.course_studio import prompts
from app.services.course_studio.engine import BudgetPaused, CallSpec, studio_call
from app.services.course_studio.html import html_to_text, markdown_to_html
from app.services.course_studio.outputs import StepError, parse

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 3
# A proposal held by a spend stop is tried again at most once a minute.
PAUSE_RETRY_SECONDS = 60
PAUSE_PREFIX = "Paused"

SPECS = {
    "build": CallSpec("path_build", "main", 16000, "medium"),
    "improve": CallSpec("path_improve", "main", 16000, "low"),
    "domains": CallSpec("cert_domains", "main", 16000, "medium"),
}

LEVELS = ("beginner", "intermediate", "advanced")
# Copy fields each kind has (certifications have no audience, prerequisites
# or outcomes columns).
PATH_FIELDS = ("description", "audience", "prerequisites", "outcomes", "faqs")
CERT_FIELDS = ("description", "faqs")
FACT_LIMITS = {"exam_duration": 100, "exam_questions": 150, "exam_fee": 100, "exam_delivery": 150, "official_url": 1024}
MAX_LESSONS_PER_COURSE = 80
# Domain map prompt: lesson titles only for the track's own courses and the
# few others whose titles are closest to the exam, within a total cap.
NEAR_COURSES = 5
MAX_PROMPT_LESSONS = 400
_STOP_WORDS = {"the", "and", "for", "with", "from", "course", "basics", "fundamentals", "introduction", "zero", "pro"}


class PathAIError(Exception):
    """A readable refusal for the admin API (status code + detail)."""

    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


# --- Reply shapes (validated, then matched against the real courses) ---


def _text(v) -> str:
    return "" if v is None else str(v).strip()


def _lines(v) -> list[str]:
    if v is None:
        return []
    if isinstance(v, str):
        v = [v]
    return [str(x).strip() for x in v if str(x).strip()]


def _level(v) -> str | None:
    v = _text(v).lower()
    return v if v in LEVELS else None


def _weight(v) -> int | None:
    """20, 20.5, "20%", "20-25%" → a whole percent 0..100, else None."""
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        n = float(v)
    else:
        m = re.search(r"\d+(?:\.\d+)?", str(v))
        if not m:
            return None
        n = float(m.group())
    return max(0, min(100, round(n)))


def _faqs(v):
    """Drops FAQ entries without both a question and an answer (one bad
    entry shouldn't sink the whole reply)."""
    if not isinstance(v, list):
        return v
    return [f for f in v if isinstance(f, dict) and _text(f.get("question")) and _text(f.get("answer"))]


def _titled(v):
    """Drops list entries (missing courses, gaps) without a usable title."""
    if not isinstance(v, list):
        return v
    return [x for x in v if isinstance(x, dict) and len(_text(x.get("title"))) >= 3]


def _http_url(v) -> str | None:
    v = _text(v)
    return v[:1024] if v.lower().startswith(("https://", "http://")) else None


class FaqOut(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    answer: str = Field(min_length=1, max_length=5000)

    _strip = field_validator("question", "answer", mode="before")(_text)


class CourseChoice(BaseModel):
    course_id: str
    title: str = ""
    stage: str | None = None
    reason: str = ""

    _strip = field_validator("course_id", "title", "reason", mode="before")(_text)

    @field_validator("stage", mode="before")
    @classmethod
    def _stage(cls, v):
        return _text(v)[:120] or None


class MissingCourse(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    reason: str = ""
    stage: str | None = None
    level: str | None = None
    after_course_id: str | None = None
    job_id: str | None = None
    # Set when the course job is approved before the proposal is applied.
    course_id: str | None = None

    _strip = field_validator("title", "reason", mode="before")(_text)
    _level = field_validator("level", mode="before")(_level)

    @field_validator("stage", mode="before")
    @classmethod
    def _stage(cls, v):
        return _text(v)[:120] or None

    @field_validator("after_course_id", mode="before")
    @classmethod
    def _after(cls, v):
        return _text(v) or None


class DomainWeight(BaseModel):
    name: str = Field(min_length=1, max_length=300)
    weight: int | None = None

    _name = field_validator("name", mode="before")(_text)
    _w = field_validator("weight", mode="before")(_weight)


class ExamFacts(BaseModel):
    exam_duration: str | None = None
    exam_questions: str | None = None
    exam_fee: str | None = None
    exam_delivery: str | None = None
    official_url: str | None = None
    exam_domains: list[DomainWeight] = []

    @field_validator("exam_duration", "exam_questions", "exam_fee", "exam_delivery", mode="before")
    @classmethod
    def _fact(cls, v, info):
        return _text(v)[: FACT_LIMITS[info.field_name]] or None

    _url = field_validator("official_url", mode="before")(_http_url)


class BuildOut(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = ""
    audience: str = ""
    prerequisites: str = ""
    outcomes: list[str] = []
    faqs: list[FaqOut] = []
    courses: list[CourseChoice] = []
    missing: list[MissingCourse] = []
    certification: ExamFacts | None = None

    _strip = field_validator("title", "description", "audience", "prerequisites", mode="before")(_text)
    _outcomes = field_validator("outcomes", mode="before")(_lines)
    _faqs = field_validator("faqs", mode="before")(_faqs)
    _missing = field_validator("missing", mode="before")(_titled)


class ImproveFields(BaseModel):
    description: str | None = None
    audience: str | None = None
    prerequisites: str | None = None
    outcomes: list[str] | None = None
    faqs: list[FaqOut] | None = None

    _faqs = field_validator("faqs", mode="before")(_faqs)


class OrderEntry(BaseModel):
    course_id: str
    title: str = ""
    stage: str | None = None

    _strip = field_validator("course_id", "title", mode="before")(_text)

    @field_validator("stage", mode="before")
    @classmethod
    def _stage(cls, v):
        return _text(v)[:120] or None


class Gap(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    reason: str = ""

    _strip = field_validator("title", "reason", mode="before")(_text)


class ImproveOut(BaseModel):
    fields: ImproveFields = ImproveFields()
    order: list[OrderEntry] = []
    gaps: list[Gap] = []

    _gaps = field_validator("gaps", mode="before")(_titled)


class Cover(BaseModel):
    course_id: str
    course_title: str = ""
    lesson_id: str | None = None
    lesson_title: str | None = None

    _strip = field_validator("course_id", "course_title", mode="before")(_text)

    @field_validator("lesson_id", "lesson_title", mode="before")
    @classmethod
    def _opt(cls, v):
        return _text(v) or None


class DomainOut(BaseModel):
    name: str = Field(min_length=1, max_length=300)
    weight: int | None = None
    covered_by: list[Cover] = []
    uncovered: bool = False

    _name = field_validator("name", mode="before")(_text)
    _w = field_validator("weight", mode="before")(_weight)


class DomainsOut(BaseModel):
    source_url: str | None = None
    domains: list[DomainOut] = Field(default_factory=list, max_length=40)

    _url = field_validator("source_url", mode="before")(_http_url)


# --- Course catalog for the prompt (and for matching) ---


@dataclass
class CourseInfo:
    id: str
    title: str
    status: str
    description: str
    sections: list[str]
    lessons: dict[str, str] = field(default_factory=dict)  # lesson id -> title, in course order


def _plain(html: str | None, limit: int = 300) -> str:
    text = re.sub(r"<[^>]+>", " ", html or "")
    text = re.sub(r"\s+", " ", text).strip()
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


async def course_catalog(db: AsyncSession, extra_ids: list[uuid.UUID] | tuple = ()) -> dict[str, CourseInfo]:
    """Every published or coming-soon course, plus `extra_ids` (the target's
    own courses, whatever their status), with section and lesson titles."""
    cond = Course.status.in_((CourseStatus.PUBLISHED, CourseStatus.COMING_SOON))
    if extra_ids:
        cond = or_(cond, Course.id.in_(list(extra_ids)))
    courses = await db.scalars(
        select(Course)
        .where(cond)
        .order_by(Course.title)
        .options(selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson))
    )
    out: dict[str, CourseInfo] = {}
    for c in courses:
        lessons: dict[str, str] = {}
        for sec in sorted(c.sections, key=lambda x: x.order):
            for link in sorted(sec.lesson_links, key=lambda x: x.order):
                lessons[str(link.lesson.id)] = link.lesson.title
        out[str(c.id)] = CourseInfo(
            id=str(c.id), title=c.title, status=c.status.value, description=_plain(c.description),
            sections=[s.title for s in sorted(c.sections, key=lambda x: x.order)], lessons=lessons,
        )
    return out


def _catalog_text(catalog: dict[str, CourseInfo], lessons_for: list[str] = ()) -> str:
    """One JSON line per course; lesson titles only for `lessons_for` (in
    that order of priority) and at most MAX_PROMPT_LESSONS in all."""
    budget = MAX_PROMPT_LESSONS
    with_lessons: dict[str, list[dict]] = {}
    for cid in lessons_for:
        course = catalog.get(cid)
        if course is None or budget <= 0:
            continue
        take = list(course.lessons.items())[: min(MAX_LESSONS_PER_COURSE, budget)]
        with_lessons[cid] = [{"id": i, "title": t} for i, t in take]
        budget -= len(take)
    rows = []
    for c in catalog.values():
        row = {
            "id": c.id, "title": c.title, "status": c.status.lower(), "description": c.description,
            "sections": c.sections,
        }
        if c.id in with_lessons:
            row["lessons"] = with_lessons[c.id]
        rows.append(json.dumps(row, ensure_ascii=False))
    return "\n".join(rows) or "(no courses yet)"


def _words(text: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", text.lower()) if len(w) > 1 and w not in _STOP_WORDS}


def lesson_courses(target: Certification, catalog: dict[str, CourseInfo], exams: list[str]) -> list[str]:
    """The track's own courses, then up to NEAR_COURSES others sharing the
    most title words with the certification and its exams."""
    own = [str(i.course_id) for i in _items(target)]
    words = _words(" ".join([target.title, *exams]))
    scored = sorted(
        ((len(words & _words(c.title)), c.title, c.id) for c in catalog.values() if c.id not in own),
        key=lambda x: (-x[0], x[1]),
    )
    return own + [cid for score, _, cid in scored if score > 0][:NEAR_COURSES]


# --- Targets ---


async def load_target(db: AsyncSession, kind: str, target_id: uuid.UUID) -> LearningPath | Certification | None:
    if kind == "path":
        return await db.get(
            LearningPath, target_id,
            options=(selectinload(LearningPath.items).selectinload(LearningPathCourse.course),),
        )
    return await db.get(
        Certification, target_id,
        options=(
            selectinload(Certification.items).selectinload(CertificationCourse.course),
            selectinload(Certification.tools),
        ),
    )


def _items(target) -> list:
    return sorted(target.items, key=lambda i: i.order)


def _current_copy(kind: str, target) -> dict:
    # Plain text, not the stored HTML: the model answers in Markdown.
    data = {"title": target.title, "description": html_to_text(target.description), "faqs": target.faqs or []}
    if kind == "path":
        data |= {
            "audience": target.audience or "", "prerequisites": target.prerequisites or "",
            "outcomes": target.outcomes or [],
        }
    data["courses"] = [
        {"course_id": str(i.course_id), "title": i.course.title, "stage": i.stage} for i in _items(target)
    ]
    return data


# --- Prompts ---

COURSE_RULES = (
    "Use only courses from the list you are given, by their exact id. Never invent a course id. "
    "Where a needed course is not in the list, name it under \"missing\" (or \"gaps\") instead."
)

BUILD_PATH_SHAPE = """Reply with one JSON object only, exactly this shape:
{"title": str, "description": str (2 or 3 short paragraphs, Markdown), "audience": str (one or two sentences),
 "prerequisites": str (one or two sentences), "outcomes": [str] (4 to 8 "you will be able to" lines),
 "faqs": [{"question": str, "answer": str}] (3 to 6),
 "courses": [{"course_id": id from the list, "title": str, "stage": str (short stage label such as "Foundations"), "reason": str (one sentence)}],
 "missing": [{"title": str (a plain course title), "reason": str, "stage": str, "level": "beginner" | "intermediate" | "advanced",
              "after_course_id": id of the chosen course it should follow, or null}]}
Order "courses" the way a learner should take them; consecutive courses share a stage label."""

BUILD_CERT_SHAPE = """Reply with one JSON object only, exactly this shape:
{"title": str (the certification's name with its exam code), "description": str (2 or 3 short paragraphs, Markdown),
 "audience": "", "prerequisites": "", "outcomes": [],
 "faqs": [{"question": str, "answer": str}] (3 to 6, about the exam and how to prepare),
 "courses": [{"course_id": id from the list, "title": str, "stage": str (short step label such as "Foundations" or "Exam prep"), "reason": str}],
 "missing": [{"title": str, "reason": str, "stage": str, "level": "beginner" | "intermediate" | "advanced", "after_course_id": id or null}],
 "certification": {"exam_duration": str, "exam_questions": str, "exam_fee": str, "exam_delivery": str,
                   "official_url": str (the official exam guide page, https://),
                   "exam_domains": [{"name": str, "weight": int (percent of the exam)}]}}
Give exam facts only as the official exam guide states them; leave a fact as "" when you are not sure. The admin checks every fact against the official page before publishing."""

IMPROVE_SHAPE = """Reply with one JSON object only, exactly this shape:
{"fields": {%s},
 "order": [{"course_id": id from the list, "title": str, "stage": str}],
 "gaps": [{"title": str (a course or topic that is missing), "reason": str}]}
Include a field only when your version is clearly better; leave out fields that are fine as they are.
"order" is the full suggested course order with stage labels (the current courses, plus any course from the list that should be added)."""

DOMAINS_SHAPE = """Reply with one JSON object only, exactly this shape:
{"source_url": str (the official exam guide page, https://) or null,
 "domains": [{"name": str, "weight": int (percent of the exam),
              "covered_by": [{"course_id": id from the list, "course_title": str, "lesson_id": id of a lesson in that course or null, "lesson_title": str or null}],
              "uncovered": bool}]}
List the official exam domains (sections) with their weights as the official exam guide states them. For each,
name the course or lessons that teach it, matched by their real titles; prefer this track's own courses. When
nothing in the list covers a domain, give an empty "covered_by" and "uncovered": true."""


def build_prompts(s: CourseStudioSettings, p: AIPathProposal, catalog: dict[str, CourseInfo]) -> tuple[str, str]:
    is_cert = p.kind == "certification"
    role = "the certification prep designer" if is_cert else "the learning path designer"
    system = prompts.system_prompt(
        role, s.brand_name, s.style_notes,
        ("Design a certification prep track: the courses a learner takes, in order, to pass the exam."
         if is_cert else
         "Design a learning path: an ordered roadmap of self-paced courses that takes a learner to the goal.")
        + " " + COURSE_RULES + "\n\n" + (BUILD_CERT_SHAPE if is_cert else BUILD_PATH_SHAPE),
    )
    user = [
        f"{'Certification' if is_cert else 'Goal'}: {p.goal}",
        f"Audience: {p.audience or 'working professionals and students'}",
        f"Level: {p.level or 'beginner to job-ready'}",
        "Courses you can use (one JSON object per line):\n" + _catalog_text(catalog),
    ]
    return system, "\n\n".join(user)


def improve_prompts(
    s: CourseStudioSettings, p: AIPathProposal, target, catalog: dict[str, CourseInfo]
) -> tuple[str, str]:
    is_cert = p.kind == "certification"
    names = CERT_FIELDS if is_cert else PATH_FIELDS
    shapes = {
        "description": '"description"?: str (Markdown)', "audience": '"audience"?: str', "prerequisites": '"prerequisites"?: str',
        "outcomes": '"outcomes"?: [str]', "faqs": '"faqs"?: [{"question": str, "answer": str}]',
    }
    system = prompts.system_prompt(
        "the editor improving a certification prep track" if is_cert else "the editor improving a learning path",
        s.brand_name, s.style_notes,
        "Suggest a better course order and stage labels, clearer copy, and the gaps a learner would hit. "
        + COURSE_RULES + "\n\n" + IMPROVE_SHAPE % ", ".join(shapes[n] for n in names),
    )
    user = [
        f"The current {'certification track' if is_cert else 'learning path'}:\n"
        + json.dumps(_current_copy(p.kind, target), ensure_ascii=False),
        "Courses you can use (one JSON object per line):\n" + _catalog_text(catalog),
    ]
    if p.goal:
        user.insert(1, f"What the admin wants from this pass:\n{p.goal}")
    return system, "\n\n".join(user)


def domains_prompts(s: CourseStudioSettings, target: Certification, catalog: dict[str, CourseInfo]) -> tuple[str, str]:
    system = prompts.system_prompt(
        "the exam domain mapper", s.brand_name, s.style_notes,
        "Map a certification exam's official domains to the courses and lessons that teach them. " + COURSE_RULES
        + "\n\n" + DOMAINS_SHAPE,
    )
    exams = [f"{t.name} ({t.exam_code})" if t.exam_code else t.name for t in target.cert_items]
    own = [str(i.course_id) for i in _items(target)]
    lessons_for = lesson_courses(target, catalog, exams)
    user = [
        f"Certification track: {target.title}",
        f"Exam: {', '.join(exams)}" if exams else "",
        f"Official exam guide on file: {target.official_url}" if target.official_url else "",
        "Current domains on file: " + json.dumps(target.exam_domains or [], ensure_ascii=False, default=str),
        "This track's own courses (ids): " + json.dumps(own),
        "Courses and their lessons (one JSON object per line):\n" + _catalog_text(catalog, lessons_for),
    ]
    return system, "\n\n".join(x for x in user if x)


# --- Matching (drop anything not in the catalog) ---


def match_build(kind: str, out: BuildOut, catalog: dict[str, CourseInfo]) -> dict:
    seen: set[str] = set()
    courses = []
    for c in out.courses:
        if c.course_id in catalog and c.course_id not in seen:
            seen.add(c.course_id)
            courses.append({**c.model_dump(), "title": catalog[c.course_id].title})
    missing = []
    for m in out.missing:
        d = m.model_dump()
        d["job_id"] = d["course_id"] = None  # never from the model
        if d["after_course_id"] not in seen:
            d["after_course_id"] = None
        missing.append(d)
    data = out.model_dump()
    data["courses"], data["missing"] = courses, missing
    if kind == "certification":
        data["audience"], data["prerequisites"], data["outcomes"] = "", "", []
        data["certification"] = (out.certification or ExamFacts()).model_dump()
    else:
        data.pop("certification", None)
    return data


def match_improve(kind: str, out: ImproveOut, catalog: dict[str, CourseInfo]) -> dict:
    names = CERT_FIELDS if kind == "certification" else PATH_FIELDS
    fields = {k: v for k, v in out.fields.model_dump().items() if k in names and v is not None}
    for k in ("description", "audience", "prerequisites"):
        if k in fields:
            fields[k] = fields[k].strip()
    if "outcomes" in fields:
        fields["outcomes"] = _lines(fields["outcomes"])
    # An empty suggestion would wipe the field on apply: it isn't one.
    fields = {k: v for k, v in fields.items() if v not in ("", [])}
    seen: set[str] = set()
    order = []
    for o in out.order:
        if o.course_id in catalog and o.course_id not in seen:
            seen.add(o.course_id)
            order.append({**o.model_dump(), "title": catalog[o.course_id].title})
    return {"fields": fields, "order": order, "gaps": [g.model_dump() for g in out.gaps]}


def match_domains(out: DomainsOut, catalog: dict[str, CourseInfo]) -> dict:
    domains = []
    for d in out.domains:
        covers, seen = [], set()
        for c in d.covered_by:
            course = catalog.get(c.course_id)
            if course is None:
                continue
            lesson_id = c.lesson_id if c.lesson_id in course.lessons else None
            key = (c.course_id, lesson_id)
            if key in seen:
                continue
            seen.add(key)
            covers.append({
                "course_id": course.id, "course_title": course.title, "lesson_id": lesson_id,
                "lesson_title": course.lessons[lesson_id] if lesson_id else None,
            })
        domains.append({"name": d.name, "weight": d.weight, "covered_by": covers, "uncovered": not covers})
    return {"source_url": out.source_url, "domains": domains}


# --- Running a proposal (worker) ---


async def run_proposal(db: AsyncSession, s: CourseStudioSettings, p: AIPathProposal) -> None:
    """One attempt. Raises BudgetPaused / AIProviderError / StepError; on
    success saves the matched proposal and marks it ready."""
    target = None
    extra: list[uuid.UUID] = []
    if p.action != "build":
        target = await load_target(db, p.kind, p.target_id) if p.target_id else None
        if target is None:
            raise StepError("The learning path or certification no longer exists.")
        extra = [i.course_id for i in target.items]
    catalog = await course_catalog(db, extra)
    if p.action == "build":
        system, user = build_prompts(s, p, catalog)
    elif p.action == "improve":
        system, user = improve_prompts(s, p, target, catalog)
    else:
        system, user = domains_prompts(s, target, catalog)
    spec = SPECS[p.action]
    started = datetime.now(timezone.utc)
    try:
        result = await studio_call(db, s, spec, system, user, job_id=None, item_id=None)
    finally:
        # Paid for whatever happens next (also a cut-off, refused or lost
        # reply): add what the usage log recorded to the proposal.
        await _add_logged_cost(db, p, spec, started)
    if p.action == "build":
        data = match_build(p.kind, parse(BuildOut, result.text, "proposal"), catalog)
    elif p.action == "improve":
        data = match_improve(p.kind, parse(ImproveOut, result.text, "proposal"), catalog)
    else:
        data = match_domains(parse(DomainsOut, result.text, "domain map"), catalog)
    await db.refresh(p)
    if p.status != "running":  # discarded meanwhile
        return
    p.proposal = data
    p.status = "ready"
    p.error = None
    p.attempts = 0
    await db.commit()


async def _add_logged_cost(db: AsyncSession, p: AIPathProposal, spec: CallSpec, since: datetime) -> None:
    """Usage rows have no proposal id; this worker makes one call at a time
    (advisory lock), so the rows for this purpose since the call began are
    this proposal's."""
    await db.rollback()
    cost = await db.scalar(
        select(func.coalesce(func.sum(AIUsageLog.cost_inr), 0)).where(
            AIUsageLog.created_at >= since, AIUsageLog.job_id.is_(None),
            AIUsageLog.purpose.in_((spec.purpose, f"{spec.purpose} (no reply)"[:40])),
        )
    )
    if cost:
        await db.execute(
            update(AIPathProposal).where(AIPathProposal.id == p.id)
            .values(cost_inr=AIPathProposal.cost_inr + cost).execution_options(synchronize_session=False)
        )
    await db.commit()


def _err(exc: Exception) -> str:
    return (str(exc) or type(exc).__name__)[:1000]


async def _attempt_failed(db: AsyncSession, p: AIPathProposal, error: str) -> None:
    await db.refresh(p)
    if p.status != "running":
        return
    p.attempts += 1
    p.error = error
    p.status = "failed" if p.attempts >= MAX_ATTEMPTS else "queued"
    await db.commit()


async def run_next_proposal(db: AsyncSession, s: CourseStudioSettings) -> bool:
    """The worker's proposal unit: runs the oldest queued proposal. True if a
    call was made (or failed); False if there was none or a spend stop held
    it (it stays queued with the reason in `error`)."""
    from app.services.error_log import record_error

    # Only this worker runs proposals (advisory lock), one at a time, so one
    # still "running" here was cut off by a restart.
    await db.execute(
        update(AIPathProposal).where(AIPathProposal.status == "running").values(status="queued")
        .execution_options(synchronize_session=False)
    )
    await db.commit()
    settled = datetime.now(timezone.utc) - timedelta(seconds=PAUSE_RETRY_SECONDS)
    p = await db.scalar(
        select(AIPathProposal)
        .where(
            AIPathProposal.status == "queued",
            or_(
                AIPathProposal.error.is_(None),
                ~AIPathProposal.error.startswith(PAUSE_PREFIX),
                AIPathProposal.updated_at < settled,
            ),
        )
        .order_by(AIPathProposal.created_at)
        .limit(1)
    )
    if p is None:
        return False
    p.status = "running"
    await db.commit()
    try:
        await run_proposal(db, s, p)
    except BudgetPaused as exc:
        await db.rollback()
        await db.refresh(p)
        if p.status == "running":
            p.status = "queued"
            reason = exc.reason if exc.reason.startswith(PAUSE_PREFIX) else f"{PAUSE_PREFIX}: {exc.reason}"
            p.error = reason[:300]
            p.updated_at = datetime.now(timezone.utc)
        await db.commit()
        return False
    except (AIProviderError, StepError) as exc:
        await db.rollback()
        await _attempt_failed(db, p, _err(exc))
    except Exception as exc:
        logger.exception("course studio path proposal failed")
        await record_error(exc, source="course_studio", path="path_proposal")
        await db.rollback()
        await _attempt_failed(db, p, "Unexpected error while writing the proposal (see Admin → Errors).")
    return True


# --- Apply ---


async def _unique_slug(db: AsyncSession, model, title: str, fallback: str) -> str:
    """Same rule as the admin create routes: slugified title, a short random
    suffix while taken."""
    from app.core.slugify import slugify

    base = slugify(title)[:200] or fallback
    slug = base
    while await db.scalar(select(model.id).where(model.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


def _validated_copy(kind: str, values: dict) -> dict:
    """Runs kept copy through the admin PATCH schemas (same cleaning and
    limits as a manual edit)."""
    from app.schemas.certification import CertificationUpdate
    from app.schemas.learning_path import LearningPathUpdate

    schema = CertificationUpdate if kind == "certification" else LearningPathUpdate
    if "description" in values:
        # The model (and the review form) write Markdown; pages render HTML.
        text = (values["description"] or "").strip()
        values = {**values, "description": markdown_to_html(text).strip() if text else None}
    try:
        clean = schema.model_validate(values).model_dump(exclude_unset=True, mode="json")
    except ValidationError as exc:
        raise PathAIError(422, f"The proposal can't be saved as it is: {exc.errors()[0].get('msg')}") from exc
    if kind == "certification" and "exam_domains" in clean:
        clean["exam_domains"] = [
            {**d, "course_id": str(d["course_id"]) if d.get("course_id") else None} for d in clean["exam_domains"]
        ]
    return clean


def _item_model(kind: str):
    return CertificationCourse if kind == "certification" else LearningPathCourse


def _new_item(kind: str, target_id: uuid.UUID, course_id: uuid.UUID, order: int, stage: str | None):
    if kind == "certification":
        return CertificationCourse(certification_id=target_id, course_id=course_id, order=order, stage=stage)
    return LearningPathCourse(learning_path_id=target_id, course_id=course_id, order=order, stage=stage)


async def _existing_course_ids(db: AsyncSession, ids: list[uuid.UUID]) -> set[uuid.UUID]:
    if not ids:
        return set()
    return set(await db.scalars(select(Course.id).where(Course.id.in_(ids))))


def _with_created_missing(chosen: list[tuple[str, str | None]], missing: list[dict]) -> list[tuple[str, str | None]]:
    """Adds courses already made from "missing" entries (job approved before
    the proposal was applied) after the course they should follow."""
    out = list(chosen)
    for m in missing:
        cid = m.get("course_id")
        if not cid or any(c == cid for c, _ in out):
            continue
        after = m.get("after_course_id")
        pos = next((i + 1 for i, (c, _) in enumerate(out) if c == after), len(out))
        out.insert(pos, (cid, m.get("stage")))
    return out


def _uuid(v) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(v))
    except (TypeError, ValueError):
        return None


def _with_admin_copy(data: dict, edits: dict | None) -> dict:
    """The proposal with the admin's edits from the review screen on top:
    copy fields replace the proposal's, certification facts are merged,
    `stages` overrides the stage per course."""
    if not edits:
        return data
    data = copy.deepcopy(data)
    for k in ("title", "description", "audience", "prerequisites", "outcomes", "faqs"):
        if k in edits and edits[k] is not None:
            data[k] = edits[k]
    if edits.get("certification"):
        data["certification"] = {**(data.get("certification") or {}), **edits["certification"]}
    stages = edits.get("stages") or {}
    for c in data.get("courses") or []:
        if c["course_id"] in stages:
            c["stage"] = (stages[c["course_id"]] or "").strip()[:120] or None
    data["_stages"] = {k: (v or "").strip()[:120] or None for k, v in stages.items()}
    return data


async def _add_with_unique_slug(db: AsyncSession, make, model, title: str, fallback: str):
    """Adds the new path / certification. Two applies at once can pick the
    same free slug: the loser retries once with a fresh suffix."""
    for attempt in range(2):
        slug = await _unique_slug(db, model, title, fallback)
        if attempt:
            slug = f"{slug}-{uuid.uuid4().hex[:6]}"
        target = make(slug)
        try:
            async with db.begin_nested():
                db.add(target)
                await db.flush()
            return target
        except IntegrityError as exc:
            # Only a slug clash is worth a retry; anything else is a real error.
            if "slug" not in str(exc.orig):
                raise
            if attempt:
                raise PathAIError(409, "Couldn't pick a free web address (slug). Try again.") from None
    raise AssertionError("unreachable")


async def apply_build(
    db: AsyncSession, p: AIPathProposal, keep: list[str] | None, course_ids: list[uuid.UUID] | None,
    edits: dict | None = None,
) -> uuid.UUID:
    data = _with_admin_copy(p.proposal or {}, edits)
    kept = set(keep) if keep is not None else {"description", "audience", "prerequisites", "outcomes", "faqs", "certification"}
    # Fields the admin edited are saved whatever `keep` says.
    kept |= {k for k, v in (edits or {}).items() if v is not None and k != "stages"}
    names = CERT_FIELDS if p.kind == "certification" else PATH_FIELDS
    values = {k: data.get(k) for k in names if k in kept}
    if p.kind == "certification" and "certification" in kept and data.get("certification"):
        facts = data["certification"]
        values |= {k: facts.get(k) for k in FACT_LIMITS}
        values["exam_domains"] = [
            {"name": d["name"], "weight_percent": d.get("weight"), "course_id": None}
            for d in facts.get("exam_domains") or []
        ]
    clean = _validated_copy(p.kind, values)
    title = (data.get("title") or p.goal or "Untitled").strip()[:255]

    stages = {c["course_id"]: c.get("stage") for c in data.get("courses") or []} | data.get("_stages", {})
    if course_ids is None:
        chosen = [(c["course_id"], c.get("stage")) for c in data.get("courses") or []]
    else:
        chosen = [(str(c), stages.get(str(c))) for c in dict.fromkeys(course_ids)]
    chosen = _with_created_missing(chosen, data.get("missing") or [])
    found = await _existing_course_ids(db, [uuid.UUID(c) for c, _ in chosen])
    unknown = [c for c, _ in chosen if uuid.UUID(c) not in found]
    if unknown and course_ids is not None and any(str(c) in unknown for c in course_ids):
        raise PathAIError(422, "Some of the chosen courses no longer exist.")
    chosen = [(c, st) for c, st in chosen if uuid.UUID(c) in found]

    def make(slug: str):
        if p.kind == "certification":
            target = Certification(title=title, slug=slug, status=CertificationStatus.DRAFT)
        else:
            target = LearningPath(title=title, slug=slug, status=LearningPathStatus.DRAFT, kind=LearningPathKind.TECHNOLOGY)
        for k, v in clean.items():
            setattr(target, k, v)
        return target

    if p.kind == "certification":
        target = await _add_with_unique_slug(db, make, Certification, title, "certification")
    else:
        target = await _add_with_unique_slug(db, make, LearningPath, title, "learning-path")
    for order, (cid, stage) in enumerate(chosen):
        db.add(_new_item(p.kind, target.id, uuid.UUID(cid), order, stage))
    return target.id


async def apply_improve(
    db: AsyncSession, p: AIPathProposal, target, keep: list[str] | None, order: bool,
    course_ids: list[uuid.UUID] | None,
) -> None:
    data = p.proposal or {}
    fields = data.get("fields") or {}
    kept = set(keep) if keep is not None else set(fields)
    names = CERT_FIELDS if p.kind == "certification" else PATH_FIELDS
    clean = _validated_copy(p.kind, {k: v for k, v in fields.items() if k in kept and k in names})
    for k, v in clean.items():
        setattr(target, k, v)
    if not order:
        return
    suggested = [o for o in data.get("order") or []]
    if course_ids is not None:
        wanted = {str(c) for c in course_ids}
        suggested = [o for o in suggested if o["course_id"] in wanted]
    found = await _existing_course_ids(db, [uuid.UUID(o["course_id"]) for o in suggested])
    items = _items(target)
    by_course = {str(i.course_id): i for i in items}
    placed: set[str] = set()
    n = 0
    # Suggested courses first, in the suggested order and stages; courses the
    # suggestion leaves out stay, after them (nothing is removed).
    for o in suggested:
        cid = o["course_id"]
        if cid in placed or uuid.UUID(cid) not in found:
            continue
        placed.add(cid)
        item = by_course.get(cid)
        if item is None:
            db.add(_new_item(p.kind, target.id, uuid.UUID(cid), n, o.get("stage")))
        else:
            item.order = n
            item.stage = o.get("stage")
        n += 1
    for item in items:
        if str(item.course_id) not in placed:
            item.order = n
            n += 1


async def apply_domains(db: AsyncSession, p: AIPathProposal, target: Certification) -> None:
    """Writes names and weights in the existing exam_domains shape
    [{name, weight_percent, course_id}]. course_id: the one already on file
    for that domain name, else the first covering course that is one of the
    track's courses. facts_checked_on is left for the admin to confirm."""
    data = p.proposal or {}
    if not data.get("domains"):
        raise PathAIError(409, "This map has no exam domains, so there is nothing to save. Run Map with AI again.")
    own = {str(i.course_id) for i in target.items}
    on_file = {
        str(d.get("name", "")).strip().lower(): d.get("course_id") for d in target.exam_domains or [] if d.get("course_id")
    }
    domains = []
    for d in data.get("domains") or []:
        course_id = on_file.get(d["name"].strip().lower())
        if not course_id:
            course_id = next((c["course_id"] for c in d.get("covered_by") or [] if c["course_id"] in own), None)
        domains.append({"name": d["name"], "weight_percent": d.get("weight"), "course_id": course_id})
    clean = _validated_copy("certification", {"exam_domains": domains})
    target.exam_domains = clean["exam_domains"]


async def apply_proposal(
    db: AsyncSession, p: AIPathProposal, *, keep: list[str] | None, order: bool, course_ids: list[uuid.UUID] | None,
    edits: dict | None = None,
) -> uuid.UUID:
    """Applies a ready proposal (p should be row-locked); returns the target
    id. Commits."""
    if p.status != "ready" or not p.proposal:
        raise PathAIError(409, "Only a ready proposal can be applied.")
    if p.action == "build":
        p.target_id = await apply_build(db, p, keep, course_ids, edits)
    else:
        target = await load_target(db, p.kind, p.target_id) if p.target_id else None
        if target is None:
            raise PathAIError(404, "The learning path or certification no longer exists.")
        if p.action == "improve":
            await apply_improve(db, p, target, keep, order, course_ids)
        else:
            await apply_domains(db, p, target)
    p.status = "applied"
    await db.commit()
    return p.target_id


async def discard_proposal(db: AsyncSession, p: AIPathProposal) -> None:
    if p.status in ("applied", "discarded"):
        raise PathAIError(409, "This proposal was already applied or discarded.")
    if p.status == "running":
        raise PathAIError(409, "The AI is writing this proposal right now. Try again in a minute.")
    p.status = "discarded"
    await db.commit()


# --- Missing courses ---


async def start_missing_course(db: AsyncSession, p: AIPathProposal, index: int, admin: User) -> uuid.UUID:
    """Starts a normal course studio job for missing[index] (p row-locked),
    linked to the path or certification. Returns the job id (the existing one
    if it was started already). Commits."""
    if p.action != "build" or p.status not in ("ready", "applied") or not p.proposal:
        raise PathAIError(409, "Missing courses can be created from a ready or applied build proposal.")
    missing = p.proposal.get("missing") or []
    if not 0 <= index < len(missing):
        raise PathAIError(404, "Missing course not found")
    m = missing[index]
    if m.get("job_id") and await db.get(CourseGenJob, _uuid(m["job_id"])) is not None:
        return uuid.UUID(m["job_id"])
    label = "certification track" if p.kind == "certification" else "learning path"
    title = p.proposal.get("title") or p.goal or ""
    level = m.get("level") if m.get("level") in LEVELS else (p.level if p.level in LEVELS else None)
    audience = (p.proposal.get("audience") or p.audience or "").strip()[:500] or None
    notes = f'Part of the {label} "{title}".'
    if m.get("reason"):
        notes += f" Why it is needed: {m['reason']}"
    job = CourseGenJob(
        topic=m["title"][:200], audience=audience, level=level, notes=notes[:2000], status="outlining",
        created_by=admin.id,
        link={
            "kind": p.kind, "target_id": str(p.target_id) if p.target_id else None, "stage": m.get("stage"),
            "after_course_id": m.get("after_course_id"), "proposal_id": str(p.id), "missing_index": index,
        },
    )
    db.add(job)
    await db.flush()
    proposal = copy.deepcopy(p.proposal)  # a new object, so the JSON column is saved
    proposal["missing"][index]["job_id"] = str(job.id)
    p.proposal = proposal
    await db.commit()
    return job.id


async def add_course_to_target(
    db: AsyncSession, kind: str, target_id: uuid.UUID, course_id: uuid.UUID, stage: str | None,
    after_course_id: str | None,
) -> bool:
    """Puts a course on a path / certification after `after_course_id` (or
    at the end). False if the target is gone or already has it. No commit."""
    target = await load_target(db, kind, target_id)
    if target is None:
        return False
    items = _items(target)
    if any(i.course_id == course_id for i in items):
        return False
    pos = next((n + 1 for n, i in enumerate(items) if str(i.course_id) == after_course_id), len(items))
    new = _new_item(kind, target.id, course_id, 0, stage)
    db.add(new)
    for n, item in enumerate([*items[:pos], new, *items[pos:]]):
        item.order = n
    return True


async def add_course_from_job(db: AsyncSession, job: CourseGenJob, course: Course) -> None:
    """Called by pipeline.approve_job for a linked "missing course" job: the
    new draft course joins its path or certification. When the build proposal
    hasn't been applied yet, the course is noted on it, so applying adds it.
    No commit (approve_job commits)."""
    link = job.link or {}
    kind = link.get("kind")
    if kind not in ("path", "certification"):
        return
    target_id = _uuid(link.get("target_id"))
    proposal_id = _uuid(link.get("proposal_id"))
    proposal = None
    if proposal_id is not None:
        # Locked: an apply or another approve may be changing it too.
        proposal = await db.scalar(
            select(AIPathProposal).where(AIPathProposal.id == proposal_id).with_for_update()
            .execution_options(populate_existing=True)
        )
    if proposal is not None:
        if target_id is None and proposal.status == "applied":
            target_id = proposal.target_id
        index = link.get("missing_index")
        missing = (proposal.proposal or {}).get("missing") or []
        if isinstance(index, int) and 0 <= index < len(missing) and missing[index].get("job_id") == str(job.id):
            data = copy.deepcopy(proposal.proposal)
            data["missing"][index]["course_id"] = str(course.id)
            proposal.proposal = data
    if target_id is not None:
        await add_course_to_target(db, kind, target_id, course.id, link.get("stage"), link.get("after_course_id"))
