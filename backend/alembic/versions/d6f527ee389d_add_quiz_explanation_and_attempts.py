"""add quiz question explanation and quiz attempts

Revision ID: d6f527ee389d
Revises: a3f8c1e5d7b2
Create Date: 2026-07-10 12:01:50.000000

Supports the timed one-question-at-a-time quiz player: `explanation` is
shown per-question on the post-submit scorecard (and via practice mode's
instant-check endpoint); `quiz_attempts` records each graded run (score,
pass/fail, per-question answers) for the student's history and the admin
quiz-attempts report, distinguishing practice runs from official ones.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd6f527ee389d'
down_revision: Union[str, Sequence[str], None] = 'a3f8c1e5d7b2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('quiz_questions', sa.Column('explanation', sa.Text(), nullable=True))

    op.create_table(
        'quiz_attempts',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('quiz_id', sa.Uuid(), nullable=False),
        sa.Column('user_id', sa.Uuid(), nullable=False),
        sa.Column('course_id', sa.Uuid(), nullable=True),
        sa.Column('is_practice', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('score', sa.Integer(), nullable=False),
        sa.Column('total', sa.Integer(), nullable=False),
        sa.Column('passed', sa.Boolean(), nullable=False),
        sa.Column('answers', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['quiz_id'], ['quizzes.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['course_id'], ['courses.id']),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    op.drop_table('quiz_attempts')
    op.drop_column('quiz_questions', 'explanation')
