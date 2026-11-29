"""Premium onboarding answers (CareerProfile) and how the AI features use them.

P4-01 added pay (current/expected CTC), skill self-ratings and weak areas,
education and graduation year, and an optional WhatsApp number (stored only:
nothing is sent on WhatsApp and it never goes into AI prompts). The job-alert
choice is not an answer: it writes the P2-23 settings (User.premium_value_alerts
and JobAlertPref); see app/api/routes/onboarding.py.
"""

import re
from datetime import datetime, timezone
from typing import Literal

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
    # P4-01
    "current_ctc_lpa": ("lpa", 0),
    "expected_ctc_lpa": ("lpa", 0),
    "skill_ratings": ("ratings", 12),
    "weak_areas": ("list", 5),
    "whatsapp": ("phone", 0),
    "education_degree": ("text", 120),
    "education_field": ("text", 120),
    "education_institution": ("text", 160),
    "graduation_year": ("year", 0),
    # Wizard step to resume at (not shown anywhere).
    "last_step": ("int", 20),
}
# The P4-01 fields: members who finished onboarding before they existed get a
# one-time "Complete your profile" card until one is filled or it's dismissed.
EXTRA_FIELDS = (
    "current_ctc_lpa",
    "expected_ctc_lpa",
    "skill_ratings",
    "weak_areas",
    "whatsapp",
    "education_degree",
    "graduation_year",
)
EXTRAS_DISMISSED = "extras_card_dismissed"
JOB_ALERT_CHOICES = {
    "instant": "As soon as a strong match is published (push, or email), plus the Monday email",
    "weekly": "One email every Monday with the week's new matches; no instant job, follow-up or course-skill alerts",
    "off": "No job alerts",
}
E164 = re.compile(r"^\+[1-9]\d{7,14}$")
MAX_LPA = 500.0


class AnswerError(ValueError):
    """An answer that can't be cleaned silently (the message is shown to the learner)."""


def _lpa(value) -> float | None:
    if value in (None, ""):
        return None
    try:
        n = float(str(value).replace(",", "").strip())
    except ValueError:
        raise AnswerError("Enter CTC as lakhs per year, e.g. 6.5.") from None
    if n != n or n < 0 or n > MAX_LPA:
        raise AnswerError("Enter CTC in lakhs per year (0 to 500).")
    return round(n, 1)


def _phone(value) -> str:
    text = re.sub(r"[\s\-().]", "", str(value or ""))
    if not text:
        return ""
    if text.isdigit() and len(text) == 10:  # a bare Indian mobile number
        text = "+91" + text
    if not E164.match(text):
        raise AnswerError("Enter the WhatsApp number with its country code, e.g. +91 98765 43210.")
    return text


def _year(value) -> int | None:
    if value in (None, ""):
        return None
    try:
        year = int(value)
    except (TypeError, ValueError):
        raise AnswerError("Enter a 4-digit graduation year.") from None
    if not 1960 <= year <= datetime.now(timezone.utc).year + 6:
        raise AnswerError("Enter a graduation year between 1960 and a few years from now.")
    return year


def _ratings(value, limit: int) -> dict[str, int]:
    out: dict[str, int] = {}
    if not isinstance(value, dict):
        return out
    for name, rating in value.items():
        key = str(name).strip()[:80]
        try:
            r = int(rating)
        except (TypeError, ValueError):
            continue
        if key and 1 <= r <= 5:
            out[key] = r
    if len(out) > limit:
        raise AnswerError(f"Rate up to {limit} skills.")
    return out
CHOICES = {"status": STATUSES, "experience_years": {e: e for e in EXPERIENCE}, "timeline": TIMELINES}


def clean_answers(raw: dict) -> dict:
    """Only known keys survive. Raises AnswerError for a CTC, WhatsApp number
    or graduation year that can't be read."""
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
        elif kind == "lpa":
            out[key] = _lpa(value)
        elif kind == "phone":
            out[key] = _phone(value)
        elif kind == "year":
            out[key] = _year(value)
        elif kind == "ratings":
            out[key] = _ratings(value, limit)
    return out


def extras_needed(profile: CareerProfile | None) -> bool:
    """Finished onboarding, hasn't filled any P4-01 field and hasn't
    dismissed the "Complete your profile" card."""
    if profile is None or profile.completed_at is None:
        return False
    a = profile.answers or {}
    if a.get(EXTRAS_DISMISSED):
        return False
    return not any(a.get(k) not in (None, "", [], {}) for k in EXTRA_FIELDS)


def expected_lpa(answers: dict | None) -> float | None:
    """Expected CTC in lakhs: the P4-01 number, else the older free-text answer when it starts with one."""
    a = answers or {}
    value = a.get("expected_ctc_lpa")
    if isinstance(value, (int, float)) and value > 0:
        return float(value)
    m = re.match(r"\s*(\d+(?:\.\d+)?)", str(a.get("expected_salary_lpa") or ""))
    return float(m.group(1)) if m and float(m.group(1)) > 0 else None


def experience_estimate(answers: dict | None) -> int | None:
    """Years of experience: the middle of their answer band, else years since graduating."""
    a = answers or {}
    band = a.get("experience_years")
    if band:
        return {"0": 0, "<1": 0, "1-3": 2, "3-5": 4, "5-10": 7, "10+": 10}.get(band)
    year = a.get("graduation_year")
    if isinstance(year, int):
        return max(0, datetime.now(timezone.utc).year - year)
    return None


def job_fit_notes(answers: dict | None, job) -> list[str]:
    """Why a job may not suit them, from the pay and experience the job lists.
    Empty when the job lists neither or the learner gave neither."""
    notes: list[str] = []
    want = expected_lpa(answers)
    if want and (job.salary_currency or "INR") == "INR":
        top = job.salary_max if job.salary_max is not None else job.salary_min
        if top is not None and float(top) < want * 100000:
            notes.append("Listed pay is below your expected CTC")
    years = experience_estimate(answers)
    if years is not None and job.experience_min_years is not None and job.experience_min_years > years + 1:
        notes.append(f"Asks for {job.experience_min_years}+ years of experience")
    return notes


def weak_area_list(answers: dict | None) -> list[str]:
    """Weak areas they picked, then skills they rated 1-2 (lowest first)."""
    a = answers or {}
    out = [str(w) for w in a.get("weak_areas") or []]
    ratings = a.get("skill_ratings") or {}
    for name, rating in sorted(ratings.items(), key=lambda kv: kv[1]):
        if rating <= 2 and name not in out:
            out.append(name)
    return out


async def get_career_profile(db: AsyncSession, user_id) -> CareerProfile | None:
    return await db.scalar(select(CareerProfile).where(CareerProfile.user_id == user_id))


# Who reads what the AI writes from the context. "employer": cover letters and
# tailored CVs go to employers, so pay, self-ratings and weak areas stay out.
Audience = Literal["coach", "employer"]


def describe(answers: dict, audience: Audience = "coach") -> str:
    """One compact paragraph for AI prompts (data, not instructions).
    audience="employer" leaves out current/expected pay, skill self-ratings
    and weak areas (for text the learner sends to employers)."""
    a = answers or {}
    private = audience == "coach"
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
    if private and isinstance(a.get("current_ctc_lpa"), (int, float)):
        parts.append(f"Current CTC: {a['current_ctc_lpa']} LPA")
    if private and a.get("expected_ctc_lpa"):
        parts.append(f"Expected CTC: {a['expected_ctc_lpa']} LPA")
    elif private and a.get("expected_salary_lpa"):
        parts.append(f"Expected salary: {a['expected_salary_lpa']} LPA")
    if a.get("notice_period"):
        parts.append(f"Notice period: {a['notice_period']}")
    if a.get("weekly_hours"):
        parts.append(f"Can study {a['weekly_hours']} hours/week")
    if private and a.get("skill_ratings"):
        parts.append("Self-rated skills (1-5): " + ", ".join(f"{k} {v}" for k, v in a["skill_ratings"].items()))
    weak = weak_area_list(a) if private else []
    if weak:
        parts.append(f"Weak areas to practise first: {', '.join(weak)}")
    edu = " in ".join(x for x in (a.get("education_degree"), a.get("education_field")) if x)
    if edu:
        if a.get("education_institution"):
            edu += f", {a['education_institution']}"
        if a.get("graduation_year"):
            edu += f" ({a['graduation_year']})"
        parts.append(f"Education: {edu}")
    elif a.get("graduation_year"):
        parts.append(f"Graduation year: {a['graduation_year']}")
    if a.get("goals"):
        parts.append(f"Goals in their words: {a['goals']}")
    return "; ".join(parts)


async def career_context(db: AsyncSession, user_id, audience: Audience = "coach") -> str:
    """The learner's answers for an AI prompt. Pass audience="employer" for
    anything the learner sends to employers (cover letter, tailored CV)."""
    profile = await get_career_profile(db, user_id)
    text = describe(profile.answers, audience) if profile else ""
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
