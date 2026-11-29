"""Homepage trust settings (P5-01..P5-03): one place for the trust claims

- homepage_settings: singleton row with the learner count shown everywhere
  (default "10K+"), the rating line (4.8 from 230+ Google reviews), the
  alumni logos, the testimonials block switch/heading, and the brand
  instructor profile (bio, logo, YouTube link) shown on every course.
  Seeded with the defaults.
- footer_settings.stats: a stored learner-count or rating stat (e.g.
  "10K+ Learners", "4.8 / 5") is rewritten to the {learners} / {rating}
  placeholders, so the footer reads the same setting. Downgrade writes back
  the values saved in homepage_settings (or the defaults if it's empty).

Revision ID: f1c3a5e7b9d2
Revises: e4b8c2d6f1a9
Create Date: 2026-11-29
"""

import json
import re
import uuid

import sqlalchemy as sa
from alembic import op

revision = "f1c3a5e7b9d2"
down_revision = "e4b8c2d6f1a9"
branch_labels = None
depends_on = None

DEFAULT_BIO = (
    "Cloud, DevOps and AI engineers who build and run production systems, "
    "and turn that experience into short, hands-on courses and labs."
)
ALUMNI = ["aws", "microsoft", "ibm", "accenture", "jpmorgan"]

# "10K+ Learners", "5,000+ learners" -> "{learners} Learners"
_LEARNERS = re.compile(r"^\s*[\d.,]+\s*[kKmM]?\+?\s+(learners|students)\s*$", re.IGNORECASE)
# "4.8 / 5", "4.8/5", "4.8" -> "{rating} / 5"
_RATING = re.compile(r"^\s*[0-5](\.\d)?\s*(/\s*5)?\s*$")


def _rewrite_stats(
    stats: list[dict], to_tokens: bool, learners: str = "10K+", rating: str = "4.8"
) -> tuple[list[dict], bool]:
    changed = False
    out = []
    for stat in stats:
        stat = dict(stat)
        value = str(stat.get("value", ""))
        if to_tokens:
            match = _LEARNERS.match(value)
            if match:
                stat["value"] = "{learners} " + match.group(1).capitalize()
                changed = True
            elif _RATING.match(value) and "rating" in str(stat.get("label", "")).lower():
                stat["value"] = "{rating} / 5"
                changed = True
        else:
            if "{learners}" in value:
                stat["value"] = value.replace("{learners}", learners)
                changed = True
            if "{rating}" in stat["value"]:
                stat["value"] = stat["value"].replace("{rating}", rating)
                changed = True
        out.append(stat)
    return out, changed


def _migrate_footer(to_tokens: bool, learners: str = "10K+", rating: str = "4.8") -> None:
    bind = op.get_bind()
    rows = bind.execute(sa.text("SELECT id, stats FROM footer_settings")).fetchall()
    for row_id, stats in rows:
        if isinstance(stats, str):
            stats = json.loads(stats)
        if not isinstance(stats, list):
            continue
        new_stats, changed = _rewrite_stats(stats, to_tokens, learners, rating)
        if changed:
            bind.execute(
                sa.text("UPDATE footer_settings SET stats = CAST(:stats AS JSON) WHERE id = :id"),
                {"stats": json.dumps(new_stats), "id": row_id},
            )


def upgrade() -> None:
    op.create_table(
        "homepage_settings",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("learner_count", sa.String(40), nullable=False, server_default="10K+"),
        sa.Column("show_rating", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("rating_value", sa.String(10), nullable=False, server_default="4.8"),
        sa.Column("rating_count", sa.String(20), nullable=False, server_default="230+"),
        sa.Column("rating_source", sa.String(60), nullable=False, server_default="Google reviews"),
        sa.Column("show_alumni", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("alumni_heading", sa.String(120), nullable=False, server_default="Our alumni work at"),
        sa.Column("alumni_logos", sa.JSON(), nullable=False, server_default=json.dumps(ALUMNI)),
        sa.Column("show_testimonials", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("testimonials_heading", sa.String(120), nullable=False, server_default="What learners say"),
        sa.Column("instructor_bio", sa.Text(), nullable=False, server_default=DEFAULT_BIO),
        sa.Column("instructor_logo_url", sa.String(500), nullable=False, server_default=""),
        sa.Column("instructor_youtube_url", sa.String(500), nullable=False, server_default=""),
    )
    op.execute(sa.text("INSERT INTO homepage_settings (id) VALUES (:id)").bindparams(id=uuid.uuid4()))
    _migrate_footer(to_tokens=True)


def downgrade() -> None:
    # Put back what the admin saved, not the seed defaults.
    saved = op.get_bind().execute(
        sa.text("SELECT learner_count, rating_value FROM homepage_settings ORDER BY id LIMIT 1")
    ).first()
    learners = (saved[0] if saved else "") or "10K+"
    rating = (saved[1] if saved else "") or "4.8"
    _migrate_footer(to_tokens=False, learners=learners, rating=rating)
    op.drop_table("homepage_settings")
