"""Unit tests for error grouping used by the server error alerts (P6-08).

Run from backend/:  .venv/bin/python -m pytest tests/test_error_fingerprint.py
"""

from datetime import date

from app.services.error_log import (
    error_place,
    fingerprint_for,
    ist_day_start,
    safe_message,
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
    assert a == b == "mail · trigger · welcome"
    assert error_place(source="daily_report_loop") == "daily_report_loop"
    # An id-only path (no label) adds nothing.
    assert error_place(source="google_calendar", method="delete", path="abc123") == "google_calendar · delete"


def test_mail_place_separates_triggers():
    welcome = error_place(source="mail", method="trigger", path="welcome: a@example.com")
    reset = error_place(source="mail", method="trigger", path="password_reset: a@example.com")
    assert reset == "mail · trigger · password_reset"
    assert welcome != reset
    assert "@" not in reset
    cal = error_place(source="google_calendar", method="create", path="enrollment: Docker with Asha Rao")
    assert cal == "google_calendar · create · enrollment"
    # Other background sources never take anything from the path.
    assert error_place(source="premium_notifications", method="push", path="x: y") == "premium_notifications · push"


def test_safe_message_hides_values_and_contacts():
    db = "invalid input for query argument $1: datetime.datetime(1, 1, 1) [parameters: ('asha@example.com',)]"
    assert safe_message(db) == "invalid input for query argument $1 (values hidden)"
    wrapped = "(sqlalchemy.dialects.postgresql.asyncpg.Error) <class 'DataError'>: invalid input for query argument $2: 'x'"
    assert safe_message(wrapped) == (
        "(sqlalchemy.dialects.postgresql.asyncpg.Error) <class 'DataError'>: invalid input for query argument $2"
        " (values hidden)"
    )
    assert safe_message("duplicate key [SQL: INSERT INTO users ...]") == "duplicate key (values hidden)"
    assert safe_message("no user asha.rao+lms@example.co.in phone +91 98765 43210") == (
        "no user [email] phone [number]"
    )
    assert safe_message("") == "(no message)"
    assert safe_message("KeyError 'slug'\nsecond line") == "KeyError 'slug'"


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


def test_clear_script_rejects_out_of_range_dates():
    import pytest

    from app.scripts.clear_error_logs import parse_args

    assert parse_args(["--before", "2026-11-29"]).before == date(2026, 11, 29)
    for bad in ("0001-01-01", "9999-12-31", "29-11-2026"):
        with pytest.raises(SystemExit):
            parse_args(["--before", bad])


def test_ist_day_start():
    start = ist_day_start(date(2026, 11, 29))
    assert start.isoformat() == "2026-11-29T00:00:00+05:30"
