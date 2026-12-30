"""Unit tests for P6-05 (practice questions by topic) and P6-06 (related YouTube video).

Run from backend/:  .venv/bin/python -m pytest tests/test_p6_growth.py
or, without pytest: .venv/bin/python -m tests.test_p6_growth
"""

import uuid
from types import SimpleNamespace

from app.services.mock_readiness import (
    PRACTICE_MAX,
    PRACTICE_MIN,
    PRACTICE_MIN_LEFT,
    LANDING_COUNT,
    SAMPLE_COUNT,
    domain_slug,
    landing_questions,
    practice_sets,
    readiness_questions,
    sample_questions,
)
from app.services.youtube import normalize_youtube_url


def _pack(per_domain: dict[str, int], weights: dict[str, int]):
    questions = [
        SimpleNamespace(id=uuid.uuid4(), domain=name, order=i)
        for name, n in per_domain.items()
        for i in range(n)
    ]
    exam = SimpleNamespace(order=0, id=uuid.uuid4(), questions=questions)
    return SimpleNamespace(exams=[exam], domains=[{"name": n, "weight": w} for n, w in weights.items()])


def test_practice_sets_skip_readiness_and_samples():
    pack = _pack({"Cloud Concepts": 40, "Security & Compliance": 30, "Billing": 12}, {"Cloud Concepts": 30, "Security & Compliance": 40, "Billing": 30})
    used = {q.id for q in readiness_questions(pack)} | {q.id for q in sample_questions(pack)}
    sets = practice_sets(pack)
    assert [s[1] for s in sets][:2] == ["cloud-concepts", "security-compliance"]
    for _name, _slug, _w, qs in sets:
        assert PRACTICE_MIN <= len(qs) <= PRACTICE_MAX
        assert not used & {q.id for q in qs}
    # Deterministic.
    assert [[q.id for q in s[3]] for s in sets] == [[q.id for q in s[3]] for s in practice_sets(pack)]


def test_small_domain_gets_no_page():
    pack = _pack({"Big": 60, "Tiny": 6}, {"Big": 80, "Tiny": 20})
    assert [s[0] for s in practice_sets(pack)] == ["Big"]


def test_mid_sized_domain_gets_a_page():
    # A domain with 7-9 questions left after the readiness set and samples
    # still gets a page (5 questions), so small exam topics aren't 404s.
    pack = _pack({"Big": 60, "Mid": 12}, {"Big": 85, "Mid": 15})
    used = {q.id for q in readiness_questions(pack)} | {q.id for q in sample_questions(pack)}
    left = [q for q in pack.exams[0].questions if q.domain == "Mid" and q.id not in used]
    assert PRACTICE_MIN_LEFT <= len(left) <= 9, len(left)
    sets = {s[0]: s[3] for s in practice_sets(pack)}
    assert "Mid" in sets and len(sets["Mid"]) == PRACTICE_MIN


def test_landing_questions_are_already_public():
    # SEO-27: the landing page shows 25, all of them samples or topic-page
    # questions, so nothing beyond what was public is given away.
    pack = _pack({"Cluster": 30, "Networking": 20, "Storage": 15, "Troubleshooting": 15}, {"Cluster": 25, "Networking": 20, "Storage": 10, "Troubleshooting": 30})
    landing = landing_questions(pack)
    public = {q.id for q in sample_questions(pack)} | {q.id for s in practice_sets(pack) for q in s[3]}
    assert len(landing) == LANDING_COUNT
    assert len({q.id for q in landing}) == len(landing)
    assert {q.id for q in landing} <= public
    assert not {q.id for q in landing} & {q.id for q in readiness_questions(pack)}
    assert [q.id for q in landing[:SAMPLE_COUNT]] == [q.id for q in sample_questions(pack)]
    # Topic questions come one per topic in turn, not all from the first topic.
    assert len({q.domain for q in landing[SAMPLE_COUNT : SAMPLE_COUNT + 4]}) == len(practice_sets(pack))
    assert [q.id for q in landing] == [q.id for q in landing_questions(pack)]


def test_landing_questions_small_pack():
    # Fewer public questions than 25: show what there is, no more.
    pack = _pack({"Only": 40}, {"Only": 100})
    public = {q.id for q in sample_questions(pack)} | {q.id for s in practice_sets(pack) for q in s[3]}
    landing = landing_questions(pack)
    assert len(landing) == len(public) < LANDING_COUNT


def test_domain_slug():
    assert domain_slug("Billing, Pricing, and Support") == "billing-pricing-and-support"
    assert domain_slug("***") == "domain"


def test_normalize_youtube_url():
    ok = {
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "youtu.be/dQw4w9WgXcQ": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://m.youtube.com/watch?v=dQw4w9WgXcQ": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://youtube.com/shorts/dQw4w9WgXcQ?si=x": "https://www.youtube.com/shorts/dQw4w9WgXcQ",
        # Same verdicts as the editor's in-browser check (frontend/src/lib/youtube.ts).
        "https://YouTube.com/watch?v=dQw4w9WgXcQ": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "youtube.com/watch/?v=dQw4w9WgXcQ": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "youtu.be/dQw4w9WgXcQ/": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "youtube.com/watch?feature=x&v=dQw4w9WgXcQ#t=1": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "  ": None,
    }
    for raw, want in ok.items():
        assert normalize_youtube_url(raw) == want, raw
    bad_urls = [
        "https://vimeo.com/1", "https://youtube.com/channel/x", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
        "javascript:alert(1)", "youtube.com/shorts/dQw4w9WgXcQ/extra", "youtu.be/dQw4w9WgXcQ/extra",
        "youtu.be/dQw4w9WgXcQ&x", "https://youtube.com/watch?v=dQw4w9WgXcQ?x",
    ]
    for bad in bad_urls:
        try:
            normalize_youtube_url(bad)
        except ValueError:
            continue
        raise AssertionError(f"accepted {bad}")


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
