"""Shared test setup.

Database tests (e.g. test_premium_autopay_db.py) run only when
TEST_DATABASE_URL points at a disposable, migrated Postgres database; it is
copied into DATABASE_URL here, before any test imports app.database.
"""

import os

if os.environ.get("TEST_DATABASE_URL"):
    os.environ["DATABASE_URL"] = os.environ["TEST_DATABASE_URL"]
