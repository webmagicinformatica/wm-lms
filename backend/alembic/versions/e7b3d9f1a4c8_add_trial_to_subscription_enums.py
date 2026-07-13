"""add TRIAL value to subscription_plan and subscription_source enums

Revision ID: e7b3d9f1a4c8
Revises: b1f4e8a2c6d9
Create Date: 2026-07-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = 'e7b3d9f1a4c8'
down_revision: Union[str, Sequence[str], None] = 'b1f4e8a2c6d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # BEFORE 'STANDARD' so ordinal ordering (used as a display-order
    # fallback in a couple of places) puts Trial first, ahead of the paid
    # tiers -- Postgres 12+ allows ADD VALUE inside a transaction, but the
    # new label can't be *used* until this commits. On an incremental
    # upgrade (this migration run alone) that's a non-issue since Alembic
    # commits between separate `alembic upgrade` invocations anyway -- but
    # on a fresh database, `alembic upgrade head` runs every migration in
    # one shared transaction, so the later seed migration would try to use
    # 'TRIAL' before this one's ADD VALUE is visible. autocommit_block()
    # forces a real commit here so that's safe either way.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE subscription_plan ADD VALUE IF NOT EXISTS 'TRIAL' BEFORE 'STANDARD'")
        op.execute("ALTER TYPE subscription_source ADD VALUE IF NOT EXISTS 'TRIAL'")


def downgrade() -> None:
    # Postgres has no ALTER TYPE ... DROP VALUE -- removing an enum value
    # requires rebuilding the type, not worth it for a downgrade path here.
    pass
