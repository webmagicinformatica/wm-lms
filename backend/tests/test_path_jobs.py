"""Matching for "Jobs this path prepares you for" (PATH-08, PATH-09).

Pure tests of app/services/path_jobs.py and the public response shape; no database.
"""

from types import SimpleNamespace

import pytest

from app.api.routes.career import PathJobsRead, PublicJobRead
from app.schemas.learning_path import JobFields
from app.services.path_jobs import hiring_companies, match_path_jobs


def job(title, company, *tags):
    return SimpleNamespace(
        title=title,
        company_name=company,
        tags=[SimpleNamespace(name=t) for t in tags],
        apply_url="https://example.com/apply",
        apply_email="jobs@example.com",
    )


# Newest first, as published_jobs() returns them.
JOBS = [
    job("Frontend Developer", "Acme", "React", "CSS"),  # 0 path skills
    job("Platform Engineer", "Globex", "Kubernetes", "Terraform", "AWS"),  # 3 shared skills
    job("Data Analyst", "Initech", "Docker"),  # 1 shared skill: excluded
    job("Senior DevOps Engineer", "Acme", "Jenkins"),  # title match, 0 shared
    job("Cloud Support Associate", "Globex", "Docker", "AWS"),  # 2 shared
]
KEYS = {"kubernetes", "terraform", "aws", "docker"}


def test_keywords_match_titles_only():
    # With keywords, skill overlap alone doesn't count (too loose on big paths).
    titles = [m.job.title for m in match_path_jobs(JOBS, ["devops", "platform engineer"], KEYS)]
    assert titles == ["Platform Engineer", "Senior DevOps Engineer"] or titles == ["Senior DevOps Engineer", "Platform Engineer"]
    assert "Cloud Support Associate" not in titles


def test_no_keywords_falls_back_to_two_skills():
    titles = [m.job.title for m in match_path_jobs(JOBS, [], KEYS)]
    assert titles == ["Platform Engineer", "Cloud Support Associate"]  # 3 shared, then 2; 1 shared excluded


def test_ranking_title_matches_by_overlap_then_newest():
    newer = job("DevOps Lead", "Hooli")  # title match, 0 shared, newest
    matches = match_path_jobs([newer] + JOBS, ["devops", "platform engineer"], KEYS)
    assert [m.job.title for m in matches] == ["Platform Engineer", "DevOps Lead", "Senior DevOps Engineer"]


def test_keywords_case_insensitive_and_no_keywords():
    assert [m.job.title for m in match_path_jobs(JOBS, ["  DEVOPS "], set())] == ["Senior DevOps Engineer"]
    assert match_path_jobs(JOBS, [], set()) == []


def test_companies_most_matches_first():
    matches = match_path_jobs(JOBS, ["devops", "platform"], KEYS)
    assert hiring_companies(matches) == ["Globex", "Acme"]
    assert len(hiring_companies(matches, limit=1)) == 1


def test_response_has_no_apply_links_or_slugs():
    matches = match_path_jobs(JOBS, ["devops"], KEYS)
    body = PathJobsRead(
        roles=[],
        job_count=len(matches),
        jobs=[PublicJobRead(title=m.job.title, company_name=m.job.company_name, location=None, work_mode="REMOTE") for m in matches[:3]],
        companies=hiring_companies(matches),
    ).model_dump_json()
    for leak in ("apply", "example.com", "slug", "@"):
        assert leak not in body


def test_schema_cleans_and_limits():
    f = JobFields(job_keywords=[" DevOps ", "", "devops", "Site  Reliability"], job_roles=[{"title": " SRE ", "summary": "x"}, {"title": "  "}])
    assert f.job_keywords == ["devops", "site reliability"]
    assert [r.title for r in f.job_roles] == ["SRE"]
    with pytest.raises(ValueError):
        JobFields(job_roles=[{"title": f"Role {i}"} for i in range(7)])
    with pytest.raises(ValueError):
        JobFields(job_keywords=[f"k{i}" for i in range(13)])
    with pytest.raises(ValueError):
        JobFields(job_keywords=["x" * 41])
    with pytest.raises(ValueError):
        JobFields(job_roles=[{"title": "x" * 81}])


def test_keywords_match_whole_words_only():
    jobs = [job("Retail Store Manager", "Shop"), job("AI Engineer", "Labs"), job("C++ Developer", "Games"), job("Measured Ops", "X")]
    assert [m.job.title for m in match_path_jobs(jobs, ["ai"], set())] == ["AI Engineer"]
    assert [m.job.title for m in match_path_jobs(jobs, ["c++"], set())] == ["C++ Developer"]
    assert match_path_jobs(jobs, ["sre"], set()) == []
