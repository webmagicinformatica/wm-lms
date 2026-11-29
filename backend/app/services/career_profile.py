"""Premium onboarding answers (CareerProfile) and how the AI features use them."""

import re

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.career_profile import CareerProfile

STATUSES = {
    "student": "Student",
    "fresher": "Fresher looking for a first job",
    "working": "Working professional",
    "switching": "Switching careers into tech",
    "break": "Returning after a career break",
}
EXPERIENCE = ["0", "<1", "1-3", "3-5", "5-10", "10+"]
TIMELINES = {
    "now": "Actively applying now",
    "1-3": "Within 1-3 months",
    "3-6": "Within 3-6 months",
    "exploring": "Just exploring",
}
WORK_MODES = {"remote": "Remote", "hybrid": "Hybrid", "onsite": "On-site"}

# key -> (kind, limit)
FIELDS: dict[str, tuple[str, int]] = {
    "status": ("choice", 20),
    "current_title": ("text", 120),
    "current_company": ("text", 120),
    "experience_years": ("choice", 10),
    "target_roles": ("list", 5),
    "locations": ("list", 6),
    "work_modes": ("list", 3),
    "open_to_relocate": ("bool", 0),
    "timeline": ("choice", 20),
    "expected_salary_lpa": ("text", 40),
    "notice_period": ("text", 60),
    "weekly_hours": ("int", 80),
    "goals": ("text", 1000),
}
CHOICES = {"status": STATUSES, "experience_years": {e: e for e in EXPERIENCE}, "timeline": TIMELINES}


def clean_answers(raw: dict) -> dict:
    out: dict = {}
    for key, (kind, limit) in FIELDS.items():
        if key not in raw:
            continue
        value = raw[key]
        if kind == "choice":
            out[key] = value if value in CHOICES[key] else None
        elif kind == "text":
            out[key] = str(value or "").strip()[:limit]
        elif kind == "list":
            items = [str(v).strip()[:80] for v in (value or []) if str(v).strip()]
            if key == "work_modes":
                items = [v for v in items if v in WORK_MODES]
            out[key] = list(dict.fromkeys(items))[:limit]
        elif kind == "bool":
            out[key] = bool(value)
        elif kind == "int":
            try:
                out[key] = max(0, min(limit, int(value)))
            except (TypeError, ValueError):
                out[key] = None
    return out


async def get_career_profile(db: AsyncSession, user_id) -> CareerProfile | None:
    return await db.scalar(select(CareerProfile).where(CareerProfile.user_id == user_id))


def describe(answers: dict) -> str:
    """One compact paragraph for AI prompts (data, not instructions)."""
    a = answers or {}
    parts = []
    if a.get("status"):
        parts.append(f"Situation: {STATUSES.get(a['status'], a['status'])}")
    if a.get("current_title"):
        parts.append(f"Current role: {a['current_title']}" + (f" at {a['current_company']}" if a.get("current_company") else ""))
    if a.get("experience_years"):
        parts.append(f"Experience: {a['experience_years']} years")
    if a.get("target_roles"):
        parts.append(f"Target roles: {', '.join(a['target_roles'])}")
    if a.get("locations"):
        parts.append(f"Preferred locations: {', '.join(a['locations'])}" + (" (open to relocate)" if a.get("open_to_relocate") else ""))
    if a.get("work_modes"):
        parts.append(f"Work mode: {', '.join(WORK_MODES.get(m, m) for m in a['work_modes'])}")
    if a.get("timeline"):
        parts.append(f"Job search: {TIMELINES.get(a['timeline'], a['timeline'])}")
    if a.get("expected_salary_lpa"):
        parts.append(f"Expected salary: {a['expected_salary_lpa']} LPA")
    if a.get("notice_period"):
        parts.append(f"Notice period: {a['notice_period']}")
    if a.get("weekly_hours"):
        parts.append(f"Can study {a['weekly_hours']} hours/week")
    if a.get("goals"):
        parts.append(f"Goals in their words: {a['goals']}")
    return "; ".join(parts)


async def career_context(db: AsyncSession, user_id) -> str:
    profile = await get_career_profile(db, user_id)
    text = describe(profile.answers) if profile else ""
    return f"<learner_goals>{text}</learner_goals>\n" if text else ""


def _words(text: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9+#]+", text.lower()) if w not in {"engineer", "developer", "senior", "junior", "and", "of", "the"}}


def preference_fit(answers: dict | None, title: str, location: str | None, work_mode: str | None) -> bool:
    """True when a job looks like one of the learner's target roles (and, if they
    gave places, is remote or in one of them)."""
    if not answers or not answers.get("target_roles"):
        return False
    title_words = _words(title)
    role_hit = any(_words(r) and _words(r) <= title_words for r in answers["target_roles"]) or any(
        len(_words(r) & title_words) >= 2 for r in answers["target_roles"]
    )
    if not role_hit:
        return False
    places = [p.lower() for p in answers.get("locations") or []]
    if not places or (work_mode or "").lower() == "remote":
        return True
    return any(p in (location or "").lower() for p in places) or bool(answers.get("open_to_relocate"))
