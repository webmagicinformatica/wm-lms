"""Unit tests for error grouping used by the server error alerts (P6-08).

Run from backend/:  .venv/bin/python -m pytest tests/test_error_fingerprint.py
"""

from datetime import date

from app.services.error_log import (
    error_place,
    fingerprint_for,
    ist_day_start,
    top_app_frame,
)


def _raise_here():
    raise KeyError("missing")


def _caught() -> Exception:
    try:
        _raise_here()
    except KeyError as exc:
        return exc
    raise AssertionError("unreachable")


def test_http_place_uses_route_template():
    assert error_place(source="http", method="GET", path="/api/courses/docker", route="/api/courses/{slug}") == (
        "GET /api/courses/{slug}"
    )


def test_http_place_without_route_strips_ids():
    path = "/api/orders/3f2a9c4e-1b2c-4d5e-8f90-a1b2c3d4e5f6/items/42?x=1"
    assert error_place(source="http", method="POST", path=path) == "POST /api/orders/{id}/items/{id}"


def test_background_place_ignores_path():
    a = error_place(source="mail", method="trigger", path="welcome: a@example.com")
    b = error_place(source="mail", method="trigger", path="welcome: b@example.com")
    assert a == b == "mail · trigger"
    assert error_place(source="daily_report_loop") == "daily_report_loop"


def test_top_app_frame_is_innermost_app_function_without_line_number():
    frame = top_app_frame(_caught())
    # Tests live outside app/, so there is no app frame here.
    assert frame == ""


def test_top_app_frame_finds_app_code():
    from app.services.mock_import import validate

    try:
        validate("x", {"exams": [{"title": "t", "questions": [None]}]})
    except AttributeError as exc:
        assert top_app_frame(exc) == "services/mock_import.py:validate"
    else:
        raise AssertionError("expected an AttributeError")


def test_fingerprint_is_stable_and_distinguishes_kinds():
    a = fingerprint_for("KeyError", "GET /api/x", "services/a.py:f")
    assert a == fingerprint_for("KeyError", "GET /api/x", "services/a.py:f")
    assert len(a) == 40
    assert a != fingerprint_for("ValueError", "GET /api/x", "services/a.py:f")
    assert a != fingerprint_for("KeyError", "GET /api/y", "services/a.py:f")
    assert a != fingerprint_for("KeyError", "GET /api/x", "services/a.py:g")


def test_ist_day_start():
    start = ist_day_start(date(2026, 11, 29))
    assert start.isoformat() == "2026-11-29T00:00:00+05:30"
