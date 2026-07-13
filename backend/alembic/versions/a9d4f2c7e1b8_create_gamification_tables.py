"""create gamification tables

Revision ID: a9d4f2c7e1b8
Revises: c7e29f4a1b6d
Create Date: 2026-07-12 00:00:00.000000

Adds Milestone/Achievement badge definitions plus their per-user award rows,
and an append-only points ledger the leaderboard sums over. The ledger is
append-only (never mutated/deleted, including on revoke -- a revoke writes a
negative compensating row instead) so a leaderboard window filtered by
earned_at (this month vs all-time) always reflects the true point total at
any point in time without rewriting history.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a9d4f2c7e1b8'
down_revision: Union[str, Sequence[str], None] = 'c7e29f4a1b6d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('milestones',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('slug', sa.String(length=255), nullable=False),
    sa.Column('description', sa.Text(), nullable=True),
    sa.Column('icon_url', sa.String(length=1024), nullable=True),
    sa.Column('points', sa.Integer(), nullable=False),
    sa.Column('trigger_type', sa.Enum('COURSES_COMPLETED', 'CERTIFICATES_EARNED', 'LEARNING_PATH_COMPLETED', name='milestone_trigger_type'), nullable=False),
    sa.Column('threshold', sa.Integer(), nullable=True),
    sa.Column('learning_path_id', sa.Uuid(), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['learning_path_id'], ['learning_paths.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_milestones_slug'), 'milestones', ['slug'], unique=True)

    op.create_table('milestone_awards',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('user_id', sa.Uuid(), nullable=False),
    sa.Column('milestone_id', sa.Uuid(), nullable=False),
    sa.Column('status', sa.Enum('AWARDED', 'REVOKED', name='milestone_award_status'), nullable=False),
    sa.Column('points_awarded', sa.Integer(), nullable=False),
    sa.Column('awarded_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['milestone_id'], ['milestones.id'], ),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('user_id', 'milestone_id', name='uq_milestone_award_user_milestone')
    )

    op.create_table('achievements',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('slug', sa.String(length=255), nullable=False),
    sa.Column('description', sa.Text(), nullable=True),
    sa.Column('icon_url', sa.String(length=1024), nullable=True),
    sa.Column('points', sa.Integer(), nullable=False),
    sa.Column('trigger_type', sa.Enum('QUIZ_PERFECT_SCORE', 'QUIZZES_PASSED_COUNT', 'ADMIN_MANUAL', name='achievement_trigger_type'), nullable=False),
    sa.Column('quiz_id', sa.Uuid(), nullable=True),
    sa.Column('threshold', sa.Integer(), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['quiz_id'], ['quizzes.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_achievements_slug'), 'achievements', ['slug'], unique=True)

    op.create_table('achievement_awards',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('user_id', sa.Uuid(), nullable=False),
    sa.Column('achievement_id', sa.Uuid(), nullable=False),
    sa.Column('status', sa.Enum('AWARDED', 'REVOKED', name='achievement_award_status'), nullable=False),
    sa.Column('points_awarded', sa.Integer(), nullable=False),
    sa.Column('awarded_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['achievement_id'], ['achievements.id'], ),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('user_id', 'achievement_id', name='uq_achievement_award_user_achievement')
    )

    op.create_table('points_ledger_entries',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('user_id', sa.Uuid(), nullable=False),
    sa.Column('points', sa.Integer(), nullable=False),
    sa.Column('source_type', sa.Enum('MILESTONE', 'ACHIEVEMENT', name='points_ledger_source_type'), nullable=False),
    sa.Column('milestone_award_id', sa.Uuid(), nullable=True),
    sa.Column('achievement_award_id', sa.Uuid(), nullable=True),
    sa.Column('earned_at', sa.DateTime(timezone=True), nullable=False),
    sa.ForeignKeyConstraint(['achievement_award_id'], ['achievement_awards.id'], ),
    sa.ForeignKeyConstraint(['milestone_award_id'], ['milestone_awards.id'], ),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_points_ledger_user_earned', 'points_ledger_entries', ['user_id', 'earned_at'])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('ix_points_ledger_user_earned', table_name='points_ledger_entries')
    op.drop_table('points_ledger_entries')
    op.drop_table('achievement_awards')
    op.drop_index(op.f('ix_achievements_slug'), table_name='achievements')
    op.drop_table('achievements')
    op.drop_table('milestone_awards')
    op.drop_index(op.f('ix_milestones_slug'), table_name='milestones')
    op.drop_table('milestones')
    op.execute('DROP TYPE points_ledger_source_type')
    op.execute('DROP TYPE achievement_award_status')
    op.execute('DROP TYPE achievement_trigger_type')
    op.execute('DROP TYPE milestone_award_status')
    op.execute('DROP TYPE milestone_trigger_type')
