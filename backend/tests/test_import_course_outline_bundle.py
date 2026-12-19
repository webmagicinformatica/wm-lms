"""Bundle checks of app/scripts/import_course_outline.py (P9-21), no database: a bundle file loads, and broken
bundles are rejected before any database work. (Real bundles are built and checked in wm-content since P10-11.)"""

import copy
import json

import pytest


def test_bundle_checks_and_loading_a_bundle_file(tmp_path):
    from app.scripts.import_course_outline import BundleError, check_bundle, load_bundle
    from tests.test_import_course_outline_db import _bundle

    slug = "bundle-check"
    path = tmp_path / f"{slug}.json"
    path.write_text(json.dumps(_bundle(slug)), encoding="utf-8")
    b = load_bundle(slug, path)
    assert [s["title"] for s in b["sections"]] == [s["title"] for s in _bundle(slug)["sections"]]
    with pytest.raises(BundleError):
        load_bundle(slug, tmp_path / "missing.json")
    bad = copy.deepcopy(b)
    bad["sections"][0]["lessons"][1]["title"] = bad["sections"][0]["lessons"][0]["title"]
    bad["sections"][1]["quiz"] = {"questions": [{"prompt": "x", "options": ["a", "a", "b", "c"], "correct": 5, "explanation": "y"}]}
    errs = "\n".join(check_bundle(bad, slug))
    assert "duplicate title" in errs and "10 questions" in errs and "4 different" in errs and "correct must be" in errs
    assert check_bundle(b, "other-slug")
