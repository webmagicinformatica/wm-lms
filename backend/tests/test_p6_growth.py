"""Unit tests for P6-05 (practice questions by topic) and P6-06 (related YouTube video).

Run from backend/:  .venv/bin/python -m pytest tests/test_p6_growth.py
or, without pytest: .venv/bin/python -m tests.test_p6_growth
"""

import uuid
from types import SimpleNamespace

from app.services.mock_readiness import (
    PRACTICE_MAX,
    PRACTICE_MIN,
    domain_slug,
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


def test_domain_slug():
    assert domain_slug("Billing, Pricing, and Support") == "billing-pricing-and-support"
    assert domain_slug("***") == "domain"


def test_normalize_youtube_url():
    ok = {
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "youtu.be/dQw4w9WgXcQ": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://m.youtube.com/watch?v=dQw4w9WgXcQ": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://youtube.com/shorts/dQw4w9WgXcQ?si=x": "https://www.youtube.com/shorts/dQw4w9WgXcQ",
        "  ": None,
    }
    for raw, want in ok.items():
        assert normalize_youtube_url(raw) == want, raw
    for bad in ["https://vimeo.com/1", "https://youtube.com/channel/x", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ", "javascript:alert(1)"]:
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
