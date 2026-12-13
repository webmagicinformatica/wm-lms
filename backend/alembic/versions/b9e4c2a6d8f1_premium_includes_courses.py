"""Premium includes every course (Phase 9a, P9-02 / P9-07)

- enrollment_source gets PREMIUM: a course a Premium member started. It puts
  the course in My Learning but opens it only while Premium is live
  (core/access.py).
- PREMIUM plan: ₹499 / 30 days (and monthly auto-pay), ₹2,999 / year, only where
  the old ₹399 / ₹1,999 are still set; name "Premium" (was "Premium Career");
  "Every course included" first in the feature list.
- Email triggers: "Premium Career" becomes "Premium" in label, description,
  subject and body, only in rows that still contain it.

Revision ID: b9e4c2a6d8f1
Revises: a7d3e9b5c1f8
Create Date: 2026-12-13
"""

import json

import sqlalchemy as sa
from alembic import op

revision = "b9e4c2a6d8f1"
down_revision = "a7d3e9b5c1f8"
branch_labels = None
depends_on = None

EVERY_COURSE = (
    "Every course included: All our self-paced courses with their labs, quizzes and certificates, "
    "for as long as your Premium is active."
)
TRIGGER_COLUMNS = ("label", "description", "subject", "body_html")


def _features(raw) -> list[str]:
    if raw is None:
        return []
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except ValueError:
            return []
    return [str(x) for x in raw] if isinstance(raw, list) else []


def upgrade() -> None:
    # ADD VALUE must commit before the value is used (see e7b3d9f1a4c8).
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE enrollment_source ADD VALUE IF NOT EXISTS 'PREMIUM'")

    conn = op.get_bind()
    conn.execute(sa.text(
        "UPDATE subscription_plan_definitions SET price = 499, updated_at = now() "
        "WHERE plan = 'PREMIUM' AND price = 399"
    ))
    conn.execute(sa.text(
        "UPDATE subscription_plan_definitions SET yearly_price = 2999, updated_at = now() "
        "WHERE plan = 'PREMIUM' AND yearly_price = 1999"
    ))
    conn.execute(sa.text(
        "UPDATE subscription_plan_definitions SET name = 'Premium', updated_at = now() "
        "WHERE plan = 'PREMIUM' AND name = 'Premium Career'"
    ))
    for row in conn.execute(sa.text("SELECT id, features FROM subscription_plan_definitions WHERE plan = 'PREMIUM'")):
        features = _features(row.features)
        if not any("every course" in f.lower() for f in features):
            conn.execute(
                sa.text("UPDATE subscription_plan_definitions SET features = :f, updated_at = now() WHERE id = :id"),
                {"f": json.dumps([EVERY_COURSE, *features]), "id": row.id},
            )
    for col in TRIGGER_COLUMNS:
        conn.execute(sa.text(
            f"UPDATE email_triggers SET {col} = replace({col}, 'Premium Career', 'Premium') "
            f"WHERE {col} LIKE '%Premium Career%'"
        ))


def downgrade() -> None:
    conn = op.get_bind()
    # Postgres can't drop an enum value; the rows that use it go instead
    # (they only ever opened courses through a live Premium pass).
    conn.execute(sa.text("DELETE FROM enrollments WHERE source = 'PREMIUM'"))
    conn.execute(sa.text(
        "UPDATE subscription_plan_definitions SET price = 399 WHERE plan = 'PREMIUM' AND price = 499"
    ))
    conn.execute(sa.text(
        "UPDATE subscription_plan_definitions SET yearly_price = 1999 WHERE plan = 'PREMIUM' AND yearly_price = 2999"
    ))
    conn.execute(sa.text(
        "UPDATE subscription_plan_definitions SET name = 'Premium Career' WHERE plan = 'PREMIUM' AND name = 'Premium'"
    ))
    for row in conn.execute(sa.text("SELECT id, features FROM subscription_plan_definitions WHERE plan = 'PREMIUM'")):
        features = _features(row.features)
        if EVERY_COURSE in features:
            conn.execute(
                sa.text("UPDATE subscription_plan_definitions SET features = :f WHERE id = :id"),
                {"f": json.dumps([f for f in features if f != EVERY_COURSE]), "id": row.id},
            )
    # Email wording isn't reverted: "Premium" can't be told apart from text an admin wrote.
