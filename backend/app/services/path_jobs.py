"""Jobs a learning path or certification prepares you for (PATH-08, PATH-09).

A published job on our board matches a page when its title contains one of
the page's job_keywords as whole words. Only a page with no keywords falls back to
skills: the job's tags share at least MIN_SKILL_OVERLAP skills with the page's courses.
(Skills alone are too loose on big paths: a 12-course track shares two skills with
almost any infrastructure job, so a Forward Deployed Engineer page listed SRE jobs.) Title matches rank first, then by skill
overlap, then newest (the jobs arrive newest first; the sort is stable).
"""

import re
from dataclasses import dataclass

from app.models.job import JobOpportunity
from app.services.skills import norm

MIN_SKILL_OVERLAP = 2
MAX_EXAMPLE_JOBS = 3
MAX_COMPANIES = 8


@dataclass
class PathJobMatch:
    job: JobOpportunity
    title_match: bool
    overlap: int


def match_path_jobs(
    jobs: list[JobOpportunity], keywords: list[str], skill_keys: set[str]
) -> list[PathJobMatch]:
    """`jobs` newest first (as published_jobs returns them)."""
    # Whole words only: "ai" must not match "Retail", "sre" not "measured". Plain \b fails on "c++".
    patterns = [re.compile(rf"(?<!\w){re.escape(k.strip().lower())}(?!\w)") for k in keywords if k and k.strip()]
    matches: list[PathJobMatch] = []
    for job in jobs:
        title = (job.title or "").lower()
        title_match = any(p.search(title) for p in patterns)
        overlap = len(skill_keys & {norm(t.name) for t in job.tags})
        if title_match if patterns else overlap >= MIN_SKILL_OVERLAP:
            matches.append(PathJobMatch(job=job, title_match=title_match, overlap=overlap))
    matches.sort(key=lambda m: (not m.title_match, -m.overlap))
    return matches


def hiring_companies(matches: list[PathJobMatch], limit: int = MAX_COMPANIES) -> list[str]:
    """Distinct company names, most matching jobs first (ties: best-ranked job first)."""
    counts: dict[str, int] = {}
    first_seen: dict[str, int] = {}
    names: dict[str, str] = {}
    for i, m in enumerate(matches):
        name = (m.job.company_name or "").strip()
        if not name:
            continue
        key = name.lower()
        counts[key] = counts.get(key, 0) + 1
        first_seen.setdefault(key, i)
        names.setdefault(key, name)
    order = sorted(counts, key=lambda k: (-counts[k], first_seen[k]))
    return [names[k] for k in order[:limit]]
