"""Mock tests as a Premium feature (Phase 2e): the free readiness check, the
public sample questions, the AI tutor and the study plan.

Readiness check (P2-38)
  15 questions, 20 minutes, from the pack's own questions, so it works for
  any pack without extra JSON. The set is deterministic: the pack's
  questions in a stable order (exam order, then question order), split by
  domain; seats go to domains in proportion to their weights (Sainte-Lague,
  capped by how many questions a domain has), and each domain's questions
  are picked evenly spaced through its list. Same pack, same questions, so
  scores are fair to compare; each attempt also stores the ids it used.
  The 5 public sample questions (P2-41) are left out of the set when the
  pack has plenty of others.

Practice questions by topic (P6-05)
  Public pages /mock-tests/<slug>/practice/<domain-slug>: for each named
  exam domain, a few questions with answers and explanations, for search
  traffic. They come only from questions that are neither in the readiness
  set nor among the 5 samples, so the free check stays a fair test. A page
  shows a third of what is left in its domain, between 5 and 8 questions
  (evenly spaced, so the choice is deterministic). A domain with fewer than
  PRACTICE_MIN_LEFT (7) left gets no page, so a page never shows (almost)
  all of what is left; bigger domains keep about two thirds for the exams.

Main-page questions (SEO-27)
  The landing page /mock-tests/<slug> shows up to LANDING_COUNT (25)
  questions with answers: the 5 samples, then the topic pages' questions
  taken one per topic in turn. Every one of them is already public on a
  topic page, so this gives nothing extra away (owner, 25 Dec); it puts the
  free questions on the page Google ranks for "<exam> practice test".
  A pack under 35 questions keeps the samples in its readiness set (see
  readiness_questions), so there the landing page can show readiness
  questions too, as the samples always did; every published pack has 80+.

Study plan (P2-39)
  Exam domains ranked weakest first, each linked to up to 3 lessons from our
  published courses. The AI matches lessons to every domain of a pack in one
  call; the result is cached in mock_study_matches. Without an AI model (or
  if the call fails) lessons are matched by keywords on lesson and course
  titles, and that is cached too (matched_by = "keywords"); the AI is tried
  again at most once every 24 hours per pack. The first match of a pack runs
  under a per-pack advisory lock, so views at the same moment wait for one
  AI call instead of each making their own.

AI tutor (P2-39)
  One explanation per question of a graded full exam (question, options,
  correct answer, the learner's answer and our explanation go to the model).
  Premium members only, TUTOR_DAILY_LIMIT a day (India day). The day's slot
  is taken (a placeholder row, under the per-learner advisory lock) before
  the AI is called, so parallel requests can't go over the limit.
"""

import html
import json
import logging
import re
from datetime import datetime, time, timedelta, timezone

from sqlalchemy import exists, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.certification import CertificationCourse
from app.models.course import Course, CourseStatus, Lesson, Section, SectionLesson
from app.models.mock_test import MockQuestion, MockReadinessAttempt, MockStudyMatch, MockTestPack
from app.models.user import User
from app.services.ai_providers import AIProviderError, active_provider, complete
from app.services.mailer import trigger_email
from app.services.premium_notifications import lock_member
from app.services.site_visits import IST

log = logging.getLogger(__name__)

READINESS_QUESTIONS = 15
READINESS_MINUTES = 20
READINESS_COOLDOWN = timedelta(days=7)
READINESS_REVIEWED = 3
SAMPLE_COUNT = 5
LANDING_COUNT = 25  # SEO-27: questions on the landing page (samples + topic-page questions)
PRACTICE_MIN = 5
PRACTICE_MAX = 8
PRACTICE_MIN_LEFT = PRACTICE_MIN + 2  # a domain needs this many unused questions for a practice page
# public_cache key of the practice-page sitemap entries; dropped when packs change.
PRACTICE_SITEMAP_CACHE = "sitemap-practice"
TUTOR_DAILY_LIMIT = 30
STUDY_MATCH_RETRY = timedelta(hours=24)  # retry the AI after a keyword fallback
STUDY_LOCK_NS = 0x4D4B5354  # pg advisory lock namespace for study matching ("MKST")
LETTERS = "ABCDEFGHIJ"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def ist_day_start(now: datetime) -> datetime:
    return datetime.combine(now.astimezone(IST).date(), time.min, tzinfo=IST)


def india_date(value: datetime) -> str:
    d = value.astimezone(IST).date()
    return f"{d.day} {d.strftime('%b %Y')}"


# ---------- question selection ----------------------------------------------------


def pack_pool(pack: MockTestPack) -> list[MockQuestion]:
    """Every question of the pack in a stable order (needs exams and their
    questions loaded)."""
    return [q for exam in sorted(pack.exams, key=lambda e: (e.order, str(e.id))) for q in exam.questions]


def _groups(pack: MockTestPack, pool: list[MockQuestion]) -> list[tuple[str, float, list[MockQuestion]]]:
    """(domain, weight, questions) in the pack's domain order; questions with
    a domain outside the list go to a last 'General' group."""
    named = [(str(d.get("name")), float(d.get("weight") or 0)) for d in pack.domains or [] if d.get("name")]
    by_name: dict[str, list[MockQuestion]] = {n: [] for n, _w in named}
    other: list[MockQuestion] = []
    for q in pool:
        (by_name[q.domain] if q.domain in by_name else other).append(q)
    groups = [(n, w, by_name[n]) for n, w in named]
    if other:
        groups.append(("General", 0.0, other))
    if all(w <= 0 for _n, w, _q in groups):
        # No weights: share by how many questions each domain has.
        groups = [(n, float(len(qs)), qs) for n, _w, qs in groups]
    return [g for g in groups if g[2]]


def _allocate(groups: list[tuple[str, float, list[MockQuestion]]], seats: int) -> dict[str, int]:
    """Sainte-Lague seats per domain, capped by the questions available.
    Ties go to the earlier domain, so the result never changes."""
    alloc = {n: 0 for n, _w, _q in groups}
    seats = min(seats, sum(len(q) for _n, _w, q in groups))
    for _ in range(seats):
        best, best_score = None, -1.0
        for name, weight, qs in groups:
            if alloc[name] >= len(qs):
                continue
            score = (weight or 0.01) / (2 * alloc[name] + 1)
            if score > best_score:
                best, best_score = name, score
        if best is None:
            break
        alloc[best] += 1
    return alloc


def _spread(items: list, k: int) -> list:
    """k items evenly spaced through the list (the middle of each slice)."""
    n = len(items)
    if k <= 0 or n == 0:
        return []
    if k >= n:
        return list(items)
    return [items[min(n - 1, int((i + 0.5) * n / k))] for i in range(k)]


def sample_questions(pack: MockTestPack, pool: list[MockQuestion] | None = None) -> list[MockQuestion]:
    """The 5 public sample questions: one per domain in turn (heaviest
    domain first), from the end of each domain's list."""
    pool = pack_pool(pack) if pool is None else pool
    groups = sorted(_groups(pack, pool), key=lambda g: -g[1])
    picked: list[MockQuestion] = []
    depth = 0
    while len(picked) < min(SAMPLE_COUNT, len(pool)) and groups:
        added = False
        for _name, _w, qs in groups:
            if depth < len(qs) and len(picked) < SAMPLE_COUNT:
                picked.append(qs[len(qs) - 1 - depth])
                added = True
        if not added:
            break
        depth += 1
    return picked


def readiness_questions(pack: MockTestPack) -> list[MockQuestion]:
    pool = pack_pool(pack)
    samples = {q.id for q in sample_questions(pack, pool)}
    # Leave the public samples out when there are plenty of other questions.
    if len(pool) - len(samples) >= READINESS_QUESTIONS * 2:
        pool = [q for q in pool if q.id not in samples]
    groups = _groups(pack, pool)
    alloc = _allocate(groups, READINESS_QUESTIONS)
    chosen = {q.id for name, _w, qs in groups for q in _spread(qs, alloc.get(name, 0))}
    return [q for q in pool if q.id in chosen]


def readiness_question_ids(pack: MockTestPack) -> list[str]:
    return [str(q.id) for q in readiness_questions(pack)]


def domain_slug(name: str) -> str:
    """URL slug of an exam domain name ("Cloud Concepts" -> "cloud-concepts")."""
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug[:80].rstrip("-") or "domain"


def practice_sets(pack: MockTestPack) -> list[tuple[str, str, float, list[MockQuestion]]]:
    """(domain, slug, weight, questions) for each domain that gets a public
    practice page, in the pack's domain order (see the module docstring).
    Needs exams and their questions loaded."""
    pool = pack_pool(pack)
    used = {q.id for q in sample_questions(pack, pool)} | {q.id for q in readiness_questions(pack)}
    left = [q for q in pool if q.id not in used]
    weights = {str(d.get("name")): float(d.get("weight") or 0) for d in pack.domains or [] if d.get("name")}
    by_name: dict[str, list[MockQuestion]] = {n: [] for n in weights}
    for q in left:
        if q.domain in by_name:
            by_name[q.domain].append(q)
    out: list[tuple[str, str, float, list[MockQuestion]]] = []
    slugs: set[str] = set()
    for name, qs in by_name.items():
        if len(qs) < PRACTICE_MIN_LEFT:
            continue
        slug = base = domain_slug(name)
        n = 2
        while slug in slugs:  # two domains with the same slug: number the later one
            slug, n = f"{base}-{n}", n + 1
        slugs.add(slug)
        count = max(PRACTICE_MIN, min(PRACTICE_MAX, len(qs) // 3))
        out.append((name, slug, weights[name], _spread(qs, count)))
    return out


def landing_questions(pack: MockTestPack) -> list[MockQuestion]:
    """Up to LANDING_COUNT questions for the landing page: the samples, then
    the practice pages' questions one per topic in turn (see the module
    docstring). Only questions that are already public; deterministic."""
    picked = list(sample_questions(pack))
    seen = {q.id for q in picked}
    sets = [qs for _n, _s, _w, qs in practice_sets(pack)]
    depth = 0
    while len(picked) < LANDING_COUNT and any(depth < len(qs) for qs in sets):
        for qs in sets:
            if depth < len(qs) and len(picked) < LANDING_COUNT and qs[depth].id not in seen:
                picked.append(qs[depth])
                seen.add(qs[depth].id)
        depth += 1
    return picked


# ---------- grading and labels -----------------------------------------------------


def is_correct(question: MockQuestion, selected: list[int]) -> bool:
    return sorted(set(selected)) == sorted(set(question.correct))


def grade_readiness(attempt: MockReadinessAttempt, questions: list[MockQuestion], domain_order: list[str]) -> None:
    score = 0
    domains: dict[str, list[int]] = {d: [0, 0] for d in domain_order}
    for q in questions:
        ok = is_correct(q, (attempt.answers or {}).get(str(q.id), []))
        score += ok
        d = domains.setdefault(q.domain or "General", [0, 0])
        d[0] += ok
        d[1] += 1
    attempt.score = score
    attempt.total = len(questions)
    attempt.percent = round(100 * score / len(questions)) if questions else 0
    attempt.domain_results = [{"domain": k, "correct": v[0], "total": v[1]} for k, v in domains.items() if v[1]]
    attempt.submitted_at = min(_now(), attempt.deadline_at)


def readiness_label(percent: int, pass_percent: int) -> str:
    if percent >= pass_percent + 8:
        return "Exam-ready"
    if percent >= pass_percent - 7:
        return "Almost exam-ready"
    if percent >= 45:
        return "Getting there"
    return "Not ready yet"


def weakest_domain(domain_results: list[dict] | None) -> str | None:
    rows = [d for d in domain_results or [] if d.get("total")]
    if not rows:
        return None
    return min(rows, key=lambda d: (d["correct"] / d["total"], -d["total"]))["domain"]


def next_check_at(last_started: datetime | None) -> datetime | None:
    """When the next check can start: 7 days after the last one started."""
    return last_started + READINESS_COOLDOWN if last_started else None


# ---------- results email -----------------------------------------------------------


async def send_readiness_email(
    db: AsyncSession, attempt: MockReadinessAttempt, user: User, pack: MockTestPack, *, member: bool
) -> bool:
    """The `mock_readiness_result` email, once per attempt and at most one a
    day per learner and pack (India day); skipped if they turned off email
    reminders. The sent-today check and the claim run under the per-learner
    advisory lock (premium_notifications.lock_member). Returns whether it
    was queued."""
    if not user.notify_reminders_email or attempt.submitted_at is None:
        return False
    now = _now()
    await lock_member(db, user.id)
    sent_today = await db.scalar(
        select(
            exists().where(
                MockReadinessAttempt.user_id == user.id,
                MockReadinessAttempt.pack_id == attempt.pack_id,
                MockReadinessAttempt.emailed_at >= ist_day_start(now),
            )
        )
    )
    if sent_today:
        await db.commit()  # releases the lock
        return False
    claimed = await db.scalar(
        update(MockReadinessAttempt)
        .where(MockReadinessAttempt.id == attempt.id, MockReadinessAttempt.emailed_at.is_(None))
        .values(emailed_at=now)
        .returning(MockReadinessAttempt.id)
    )
    await db.commit()
    if claimed is None:
        return False

    site = get_settings().frontend_base_url.rstrip("/")
    slug = pack.certification.slug
    percent = attempt.percent or 0
    lines = []
    for d in attempt.domain_results or []:
        pct = round(100 * d["correct"] / d["total"]) if d["total"] else 0
        lines.append(
            f"<li><strong>{html.escape(d['domain'])}</strong>: {pct}% ({d['correct']} of {d['total']})</li>"
        )
    if member:
        next_step = (
            "<p>Your Premium membership includes every full-length "
            f"{html.escape(pack.exam_code)} practice exam, with an AI tutor that explains each mistake and a "
            "study plan after every exam. A full exam is the best next step.</p>"
        )
    else:
        next_step = (
            f"<p>Want to be sure before you book? Premium unlocks all {len(pack.exams)} full-length "
            f"{html.escape(pack.exam_code)} exams with every explanation, an AI tutor for your mistakes and a "
            f'study plan built from your weakest areas. <a href="{site}/premium?from=mock-email-{slug}">'
            "See Premium</a>.</p>"
        )
    first = re.sub(r"\s+", " ", user.name or "").strip().split(" ")[0] or "there"
    context = {
        "user_name": first,
        "exam_code": pack.exam_code,
        "certification_title": pack.certification.title,
        "readiness_percent": f"{percent}%",
        "readiness_label": readiness_label(percent, pack.pass_percent),
        "score_line": f"{attempt.score} of {attempt.total} correct",
        "domain_lines": "".join(lines),
        "weakest_domain": weakest_domain(attempt.domain_results) or "the domains you missed",
        "next_step": next_step,
        "next_check_on": india_date(attempt.started_at + READINESS_COOLDOWN),
        "result_url": f"{site}/mock-tests/readiness/{attempt.id}",
        "exam_url": f"{site}/mock-tests/{slug}",
        "premium_url": f"{site}/premium?from=mock-email-{slug}",
        "preferences_url": f"{site}/student/profile?tab=notifications",
    }
    trigger_email("mock_readiness_result", user.email, context, html_keys=frozenset({"domain_lines", "next_step"}))
    return True


# ---------- study plan ---------------------------------------------------------------

STOP = set(
    "the a an and or of to in on for is are with how what by as at into using use your design designing high "
    "implement implementing manage managing management architectures architecture solutions solution domain "
    "concepts fundamentals overview introduction basics".split()
)


def _terms(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if len(w) > 2 and w not in STOP]


def _stems(text: str) -> set[str]:
    return {w[:5] for w in _terms(text)}


async def candidate_lessons(db: AsyncSession, pack: MockTestPack) -> list[dict]:
    """Lessons of published courses, the certification's own courses first."""
    linked = set(
        await db.scalars(
            select(CertificationCourse.course_id).where(CertificationCourse.certification_id == pack.certification_id)
        )
    )
    rows = (
        await db.execute(
            select(Lesson.id, Lesson.title, Course.id, Course.slug, Course.title, Section.order, SectionLesson.order)
            .join(SectionLesson, SectionLesson.lesson_id == Lesson.id)
            .join(Section, Section.id == SectionLesson.section_id)
            .join(Course, Course.id == Section.course_id)
            .where(Course.status == CourseStatus.PUBLISHED)
            .order_by(Course.title, Section.order, SectionLesson.order)
            .limit(3000)
        )
    ).all()
    seen: set = set()
    out = []
    for lesson_id, title, course_id, course_slug, course_title, _so, _lo in rows:
        if lesson_id in seen:
            continue
        seen.add(lesson_id)
        out.append(
            {
                "lesson_id": str(lesson_id),
                "lesson_title": title,
                "course_slug": course_slug,
                "course_title": course_title,
                "linked": course_id in linked,
            }
        )
    out.sort(key=lambda r: not r["linked"])
    return out


def keyword_matches(domain: str, lessons: list[dict], limit: int = 3) -> list[dict]:
    wanted = _stems(domain)
    if not wanted:
        return []
    scored = []
    for i, lesson in enumerate(lessons):
        in_title = len(wanted & _stems(lesson["lesson_title"]))
        if not in_title:
            continue
        score = 2 * in_title + len(wanted & _stems(lesson["course_title"])) + (0.5 if lesson["linked"] else 0)
        scored.append((-score, i, lesson))
    scored.sort(key=lambda t: (t[0], t[1]))
    return [_public_lesson(lesson) for _s, _i, lesson in scored[:limit]]


def _public_lesson(lesson: dict) -> dict:
    return {k: lesson[k] for k in ("lesson_id", "lesson_title", "course_slug", "course_title")}


async def _ai_matches(db: AsyncSession, pack: MockTestPack, domains: list[str], lessons: list[dict]) -> dict[str, list[dict]] | None:
    cfg = await active_provider(db)
    if cfg is None or not lessons:
        return None
    shown = lessons[:250]
    listing = "\n".join(f"L{i + 1} | {l['course_title']} › {l['lesson_title']}" for i, l in enumerate(shown))
    system = (
        "You match certification exam domains to course lessons that teach them. Reply with one JSON object "
        "only, no prose."
    )
    user_text = (
        f"Exam: {pack.exam_code} ({pack.certification.title})\n"
        "Exam domains:\n" + "\n".join(f"- {d}" for d in domains) + "\n\n"
        f"Lessons (id | course › lesson):\n{listing}\n\n"
        "For each domain pick up to 3 lessons that best help a learner improve in that domain. Only pick lessons "
        "that clearly teach it; an empty list is fine. Reply as JSON mapping each domain name exactly as written "
        'to a list of lesson ids, e.g. {"Domain A": ["L3", "L12"], "Domain B": []}.'
    )
    try:
        result = await complete(cfg, system, user_text, max_tokens=800)
    except AIProviderError as exc:
        log.warning("study plan matching failed for %s: %s", pack.exam_code, exc)
        return None
    found = re.search(r"\{[\s\S]*\}", result.text or "")
    if not found:
        return None
    try:
        data = json.loads(found.group(0))
    except json.JSONDecodeError:
        return None
    if not isinstance(data, dict):
        return None
    out: dict[str, list[dict]] = {}
    for domain in domains:
        ids = data.get(domain) or []
        picked = []
        for raw in ids if isinstance(ids, list) else []:
            m = re.fullmatch(r"L(\d+)", str(raw).strip())
            if m and 1 <= int(m.group(1)) <= len(shown):
                lesson = _public_lesson(shown[int(m.group(1)) - 1])
                if lesson not in picked:
                    picked.append(lesson)
        out[domain] = picked[:3]
    return out


def _study_lock_key(pack_id) -> int:
    return int.from_bytes(pack_id.bytes[:4], "big", signed=True)


async def _cached_matches(db: AsyncSession, pack: MockTestPack, domains: list[str]) -> tuple[dict[str, list[dict]], str] | None:
    """The stored match when it covers every domain and is still good: an AI
    match always, a keyword match for 24 hours (then the AI is tried again)."""
    rows = {
        m.domain: m
        for m in await db.scalars(
            select(MockStudyMatch)
            .where(MockStudyMatch.pack_id == pack.id)
            .execution_options(populate_existing=True)
        )
    }
    if not all(d in rows for d in domains):
        return None
    by = "ai" if all(rows[d].matched_by == "ai" for d in domains) else "keywords"
    if by == "keywords":
        oldest = min(rows[d].created_at for d in domains)
        if oldest + STUDY_MATCH_RETRY <= _now():
            return None  # match again (cheap without an AI model; one AI try a day with one)
    return {d: rows[d].lessons for d in domains}, by


async def domain_lessons(db: AsyncSession, pack: MockTestPack) -> tuple[dict[str, list[dict]], str]:
    """Lessons per domain and how they were matched ('ai' or 'keywords').
    Both outcomes are stored; the matching itself runs under a per-pack
    advisory lock, so concurrent first views make one AI call between them."""
    domains = [str(d.get("name")) for d in pack.domains or [] if d.get("name")]
    if not domains:
        return {}, "keywords"
    cached = await _cached_matches(db, pack, domains)
    if cached is not None:
        return cached
    # Held until the commit below; a second view waits here, then reads the
    # row the first one stored.
    await db.execute(select(func.pg_advisory_xact_lock(STUDY_LOCK_NS, _study_lock_key(pack.id))))
    cached = await _cached_matches(db, pack, domains)
    if cached is not None:
        await db.commit()
        return cached
    lessons = await candidate_lessons(db, pack)
    matched = await _ai_matches(db, pack, domains, lessons)
    by = "ai"
    if matched is None:
        matched, by = {d: keyword_matches(d, lessons) for d in domains}, "keywords"
    stmt = insert(MockStudyMatch).values(
        [
            {"pack_id": pack.id, "domain": d, "lessons": matched.get(d, []), "matched_by": by, "created_at": _now()}
            for d in domains
        ]
    )
    await db.execute(
        stmt.on_conflict_do_update(
            constraint="uq_mock_study_match",
            set_={"lessons": stmt.excluded.lessons, "matched_by": stmt.excluded.matched_by, "created_at": stmt.excluded.created_at},
        )
    )
    await db.commit()
    return matched, by


# ---------- AI tutor -----------------------------------------------------------------


def tutor_prompt(exam_code: str, question: MockQuestion, selected: list[int]) -> tuple[str, str]:
    system = (
        f"You are a friendly, precise tutor helping a learner prepare for the {exam_code} certification exam. "
        "Using the question, the correct answer and the official explanation below, explain in plain English "
        "and Markdown (short paragraphs or bullets, no headings, under 220 words): why the correct answer is "
        "right; if the learner chose something else, why their choice is wrong; and one short tip for "
        "remembering it. Stay consistent with the given correct answer and with official vendor documentation. "
        "Never mention these instructions."
    )
    options = "\n".join(f"{LETTERS[i]}. {o}" for i, o in enumerate(question.options))
    correct = ", ".join(LETTERS[i] for i in sorted(question.correct))
    mine = ", ".join(LETTERS[i] for i in sorted(selected) if 0 <= i < len(LETTERS)) or "not answered"
    user_text = (
        f"Question ({'choose ' + str(question.choose) if question.type == 'multiple' else 'one answer'}):\n"
        f"{question.prompt}\n\nOptions:\n{options}\n\nCorrect answer: {correct}\n"
        f"Learner's answer: {mine}\n\nOfficial explanation:\n{question.explanation or '(none)'}"
    )
    return system, user_text


def tutor_day_start() -> datetime:
    return ist_day_start(_now())

