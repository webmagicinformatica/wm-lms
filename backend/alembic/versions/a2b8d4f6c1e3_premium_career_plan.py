"""Premium Career becomes the PREMIUM plan definition (single source of truth)

- subscription_plan_definitions.yearly_price (Premium Career's 365-day pass)
- PREMIUM row: name "Premium Career", prices copied from site_features,
  feature list = what the /premium page shows, all gated features on
- site_features.premium_*_price dropped (prices now live on the plan)

Revision ID: a2b8d4f6c1e3
Revises: f1a7c3e9b5d4
Create Date: 2026-11-29
"""

import json
import uuid

import sqlalchemy as sa
from alembic import op

revision = "a2b8d4f6c1e3"
down_revision = "f1a7c3e9b5d4"
branch_labels = None
depends_on = None

FEATURES = [
    "Every certification mock test: Full-length, timed practice exams with explanations for AWS, Azure, Google Cloud and more.",
    "AI course assistant: Ask questions inside any course and get answers from its own lessons, with links to the source.",
    "Jobs matched to your skills: See roles that fit what you've completed, your match score, and the course that closes each gap.",
    "\"Am I eligible?\" for every job: A skills test, likely interview questions and an AI career coach for each role.",
    "CV builder and AI tailoring: Upload your CV or build one from your verified skills, pick a theme, download it as PDF and tailor it to each job with AI.",
    "Interview prep per role: AI mock interviews with feedback for the exact role you're applying to. (coming soon)",
    "Application tracker and job alerts: Track every application and get new matching jobs every week. (coming soon)",
]


def upgrade() -> None:
    op.add_column("subscription_plan_definitions", sa.Column("yearly_price", sa.Numeric(10, 2), nullable=True))
    conn = op.get_bind()
    monthly, yearly = conn.execute(sa.text("SELECT premium_monthly_price, premium_yearly_price FROM site_features LIMIT 1")).first() or (399, 1999)
    row = conn.execute(sa.text("SELECT id, feature_flags FROM subscription_plan_definitions WHERE plan = 'PREMIUM'")).first()
    flags = {"job_board": True, "instructor_connect": True}
    if row is None:
        conn.execute(
            sa.text(
                "INSERT INTO subscription_plan_definitions (id, plan, name, price, yearly_price, currency, features, feature_flags, updated_at) "
                "VALUES (:id, 'PREMIUM', 'Premium Career', :m, :y, 'INR', :f, :ff, now())"
            ),
            {"id": uuid.uuid4(), "m": monthly, "y": yearly, "f": json.dumps(FEATURES), "ff": json.dumps(flags)},
        )
    else:
        existing = row[1] if isinstance(row[1], dict) else json.loads(row[1] or "{}")
        merged = {**existing, **{k: True for k in existing}, **flags}
        conn.execute(
            sa.text(
                "UPDATE subscription_plan_definitions SET name='Premium Career', price=:m, yearly_price=:y, "
                "features=:f, feature_flags=:ff, updated_at=now() WHERE plan='PREMIUM'"
            ),
            {"m": monthly, "y": yearly, "f": json.dumps(FEATURES), "ff": json.dumps(merged)},
        )
    op.drop_column("site_features", "premium_monthly_price")
    op.drop_column("site_features", "premium_yearly_price")


def downgrade() -> None:
    op.add_column("site_features", sa.Column("premium_monthly_price", sa.Numeric(10, 2), nullable=False, server_default="399"))
    op.add_column("site_features", sa.Column("premium_yearly_price", sa.Numeric(10, 2), nullable=False, server_default="1999"))
    op.drop_column("subscription_plan_definitions", "yearly_price")
