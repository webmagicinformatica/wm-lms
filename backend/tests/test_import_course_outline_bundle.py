"""Bundle checks of app/scripts/import_course_outline.py (P9-21), no database: the committed pilot bundle loads and
broken bundles are rejected before any database work."""

import copy


def test_bundle_checks_and_the_committed_pilot_bundle():
    from app.scripts.import_course_outline import check_bundle, load_bundle

    slug = "devops-continuous-integration-and-deployment"
    b = load_bundle(slug)
    assert len(b["sections"]) == 12
    assert sum(len(s["lessons"]) for s in b["sections"]) == 62
    assert sum(len(s["labs"]) for s in b["sections"]) == 37  # short labs, placed after their lessons
    bad = copy.deepcopy(b)
    bad["sections"][0]["lessons"][1]["title"] = bad["sections"][0]["lessons"][0]["title"]
    bad["sections"][1]["quiz"] = {"questions": [{"prompt": "x", "options": ["a", "a", "b", "c"], "correct": 5, "explanation": "y"}]}
    errs = "\n".join(check_bundle(bad, slug))
    assert "duplicate title" in errs and "10 questions" in errs and "4 different" in errs and "correct must be" in errs
    assert check_bundle(b, "other-slug")
