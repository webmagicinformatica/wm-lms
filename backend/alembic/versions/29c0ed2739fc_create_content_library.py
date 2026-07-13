"""create content library (reusable lessons/labs/reference docs)

Revision ID: 29c0ed2739fc
Revises: 2e131348ced3
Create Date: 2026-07-08 15:00:00.000000

Turns Lesson/Lab/ReferenceDocument from course-owned rows into standalone,
reusable content owned by an instructor, attachable to any number of
(course, section) placements via new join tables. See plan doc for context.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '29c0ed2739fc'
down_revision: Union[str, Sequence[str], None] = '2e131348ced3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add nullable instructor_id columns (content ownership moves from the
    #    course to whoever authored it).
    op.add_column('lessons', sa.Column('instructor_id', sa.Uuid(), nullable=True))
    op.add_column('labs', sa.Column('instructor_id', sa.Uuid(), nullable=True))
    op.add_column('reference_documents', sa.Column('instructor_id', sa.Uuid(), nullable=True))

    # 2. Backfill instructor_id from the course that currently owns each row.
    op.execute("""
        UPDATE lessons SET instructor_id = courses.instructor_id
        FROM sections, courses
        WHERE lessons.section_id = sections.id AND sections.course_id = courses.id
    """)
    op.execute("""
        UPDATE labs SET instructor_id = courses.instructor_id
        FROM courses
        WHERE labs.course_id = courses.id
    """)
    op.execute("""
        UPDATE reference_documents SET instructor_id = courses.instructor_id
        FROM courses
        WHERE reference_documents.course_id = courses.id
    """)

    # 3. Now that every row is backfilled, enforce NOT NULL + FK.
    op.alter_column('lessons', 'instructor_id', nullable=False)
    op.alter_column('labs', 'instructor_id', nullable=False)
    op.alter_column('reference_documents', 'instructor_id', nullable=False)
    op.create_foreign_key('fk_lessons_instructor_id', 'lessons', 'users', ['instructor_id'], ['id'])
    op.create_foreign_key('fk_labs_instructor_id', 'labs', 'users', ['instructor_id'], ['id'])
    op.create_foreign_key(
        'fk_reference_documents_instructor_id', 'reference_documents', 'users', ['instructor_id'], ['id']
    )

    # 4. Create attachment tables carrying the per-placement order.
    op.create_table(
        'section_lessons',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('section_id', sa.Uuid(), nullable=False),
        sa.Column('lesson_id', sa.Uuid(), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['section_id'], ['sections.id']),
        sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('section_id', 'lesson_id', name='uq_section_lesson'),
    )
    op.create_table(
        'course_lab_attachments',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('course_id', sa.Uuid(), nullable=False),
        sa.Column('section_id', sa.Uuid(), nullable=True),
        sa.Column('lab_id', sa.Uuid(), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['course_id'], ['courses.id']),
        sa.ForeignKeyConstraint(['section_id'], ['sections.id']),
        sa.ForeignKeyConstraint(['lab_id'], ['labs.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('course_id', 'lab_id', name='uq_course_lab'),
    )
    op.create_table(
        'course_reference_doc_attachments',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('course_id', sa.Uuid(), nullable=False),
        sa.Column('section_id', sa.Uuid(), nullable=True),
        sa.Column('reference_document_id', sa.Uuid(), nullable=False),
        sa.Column('order', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['course_id'], ['courses.id']),
        sa.ForeignKeyConstraint(['section_id'], ['sections.id']),
        sa.ForeignKeyConstraint(['reference_document_id'], ['reference_documents.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('course_id', 'reference_document_id', name='uq_course_reference_doc'),
    )

    # 5. Backfill attachments from the old direct-ownership columns.
    #    gen_random_uuid() is core Postgres since v13 -- no extension needed.
    op.execute("""
        INSERT INTO section_lessons (id, section_id, lesson_id, "order")
        SELECT gen_random_uuid(), section_id, id, "order" FROM lessons
    """)
    op.execute("""
        INSERT INTO course_lab_attachments (id, course_id, section_id, lab_id, "order")
        SELECT gen_random_uuid(), course_id, section_id, id, "order" FROM labs
    """)
    op.execute("""
        INSERT INTO course_reference_doc_attachments (id, course_id, section_id, reference_document_id, "order")
        SELECT gen_random_uuid(), course_id, section_id, id, "order" FROM reference_documents
    """)

    # 6. Drop the old ownership/order columns now that attachments hold that data.
    op.drop_column('lessons', 'section_id')
    op.drop_column('lessons', 'order')
    op.drop_column('labs', 'course_id')
    op.drop_column('labs', 'section_id')
    op.drop_column('labs', 'order')
    op.drop_column('reference_documents', 'course_id')
    op.drop_column('reference_documents', 'section_id')
    op.drop_column('reference_documents', 'order')


def downgrade() -> None:
    """Best-effort: re-owns each content row to its FIRST attachment. Lossy if
    a row had been attached to more than one course/section by the time this
    runs -- downgrades are not exercised in this project's normal workflow."""
    op.add_column('reference_documents', sa.Column('order', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('reference_documents', sa.Column('section_id', sa.Uuid(), nullable=True))
    op.add_column('reference_documents', sa.Column('course_id', sa.Uuid(), nullable=True))
    op.add_column('labs', sa.Column('order', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('labs', sa.Column('section_id', sa.Uuid(), nullable=True))
    op.add_column('labs', sa.Column('course_id', sa.Uuid(), nullable=True))
    op.add_column('lessons', sa.Column('order', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('lessons', sa.Column('section_id', sa.Uuid(), nullable=True))

    op.execute("""
        UPDATE lessons SET section_id = sl.section_id, "order" = sl."order"
        FROM (SELECT DISTINCT ON (lesson_id) lesson_id, section_id, "order" FROM section_lessons) sl
        WHERE sl.lesson_id = lessons.id
    """)
    op.execute("""
        UPDATE labs SET course_id = cla.course_id, section_id = cla.section_id, "order" = cla."order"
        FROM (SELECT DISTINCT ON (lab_id) lab_id, course_id, section_id, "order" FROM course_lab_attachments) cla
        WHERE cla.lab_id = labs.id
    """)
    op.execute("""
        UPDATE reference_documents SET course_id = crda.course_id, section_id = crda.section_id, "order" = crda."order"
        FROM (
            SELECT DISTINCT ON (reference_document_id) reference_document_id, course_id, section_id, "order"
            FROM course_reference_doc_attachments
        ) crda
        WHERE crda.reference_document_id = reference_documents.id
    """)

    op.alter_column('lessons', 'section_id', nullable=False)
    op.alter_column('labs', 'course_id', nullable=False)
    op.alter_column('reference_documents', 'course_id', nullable=False)
    op.create_foreign_key(None, 'lessons', 'sections', ['section_id'], ['id'])
    op.create_foreign_key(None, 'labs', 'courses', ['course_id'], ['id'])
    op.create_foreign_key(None, 'labs', 'sections', ['section_id'], ['id'])
    op.create_foreign_key(None, 'reference_documents', 'courses', ['course_id'], ['id'])
    op.create_foreign_key(None, 'reference_documents', 'sections', ['section_id'], ['id'])

    op.drop_table('course_reference_doc_attachments')
    op.drop_table('course_lab_attachments')
    op.drop_table('section_lessons')

    op.drop_constraint('fk_reference_documents_instructor_id', 'reference_documents', type_='foreignkey')
    op.drop_column('reference_documents', 'instructor_id')
    op.drop_constraint('fk_labs_instructor_id', 'labs', type_='foreignkey')
    op.drop_column('labs', 'instructor_id')
    op.drop_constraint('fk_lessons_instructor_id', 'lessons', type_='foreignkey')
    op.drop_column('lessons', 'instructor_id')
