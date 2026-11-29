"""Unit tests for the public reviewer name on course reviews (P5-09).

Run from backend/:  .venv/bin/python -m pytest tests/test_public_name.py
or, without pytest: .venv/bin/python -m tests.test_public_name
"""

from app.api.routes.course_reviews import public_name

CASES = [
    # Normal names: first name + last initial.
    ("Priya Sharma", "Priya S."),
    ("priya sharma", "Priya S."),
    ("Priya Kumari Sharma", "Priya S."),
    ("O'Brien Smith-Jones", "O'Brien S."),
    ("McDonald Ronald", "McDonald R."),
    # Emails (WordPress display_name often defaults to the login/email).
    ("fiona.free@gmail.com", "Fiona"),
    ("FIONA_FREE99@example.com", "Fiona"),
    ("Fiona Free <fiona@x.com>", "Fiona F."),
    ("123@x.com", "Learner"),
    # Single token (a username): first piece only, capped.
    ("rahulkumar", "Rahulkumar"),
    ("averyveryverylongusernamewithoutspaces", "Averyveryverylonguse"),
    ("user_1234", "User"),
    # Titles are dropped.
    ("Dr. Priya Sharma", "Priya S."),
    ("Mr Rahul Verma", "Rahul V."),
    ("Prof. Anil", "Anil"),
    ("Dr.", "Learner"),
    # Empty / junk.
    ("", "Learner"),
    (None, "Learner"),
    ("   ", "Learner"),
    ("12345", "Learner"),
    ("Ravi <b>", "Ravi B."),
]


def test_public_name() -> None:
    for raw, expected in CASES:
        assert public_name(raw) == expected, (raw, public_name(raw), expected)


def test_public_name_never_leaks_email() -> None:
    for raw in ("fiona.free@gmail.com", "a@b.co", "Fiona Free <fiona@x.com>", "x y z@q.com"):
        assert "@" not in public_name(raw), raw


if __name__ == "__main__":
    test_public_name()
    test_public_name_never_leaks_email()
    print(f"ok: {len(CASES)} name cases + email leak check")
