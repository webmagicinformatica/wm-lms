"""create quizzes (content library: quiz + questions, section attachment)

Revision ID: c9f4a2e8d1b6
Revises: b4f9c1d6a8e2
Create Date: 2026-07-09 12:00:00.000000

Adds Quiz as a new standalone, reusable content type (owned by instructor_id,
same pattern as Lesson/Lab/ReferenceDocument) attached to Sections via
SectionQuiz, mirroring section_lessons. A Quiz holds an ordered list of
QuizQuestion rows; each question's type-specific payload (options/correct
answer) lives in a JSON `data` column validated at the API layer rather than
one column per question type -- see app/models/course.py QuizQuestion docstring.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c9f4a2e8d1b6'
down_revision: Union[str, Sequence[str], None] = 'b4f9c1d6a8e2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # create_table() auto-creates a Postgres enum type referenced by one of
    # its columns as a side effect (unlike op.add_column, which needs an
    # explicit .create() call) -- so no manual create() here.
    quiz_question_type = sa.Enum('MCQ', 'TRUE_FALSE', 'MATCH', 'FILL_BLANK', name='quiz_question_type')

    op.create_table(
        'quizzes',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('instructor_id', sa.Uuid(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_preview', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['instructor_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'quiz_questions',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('quiz_id', sa.Uuid(), nullable=False),
        sa.Column('type', quiz_question_type, nullable=False),
        sa.Column('prompt', sa.Text(), nullable=False),
        sa.Column('data', sa.JSON(), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['quiz_id'], ['quizzes.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'section_quizzes',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('section_id', sa.Uuid(), nullable=False),
        sa.Column('quiz_id', sa.Uuid(), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['section_id'], ['sections.id']),
        sa.ForeignKeyConstraint(['quiz_id'], ['quizzes.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('section_id', 'quiz_id', name='uq_section_quiz'),
    )


def downgrade() -> None:
    op.drop_table('section_quizzes')
    op.drop_table('quiz_questions')
    op.drop_table('quizzes')
    sa.Enum(name='quiz_question_type').drop(op.get_bind())
