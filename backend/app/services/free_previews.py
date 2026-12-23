"""Free previews for every course (owner, 23 Dec 2026, BLUEPRINT v53 "Free previews and paid AI courses").

Lesson 1 and lab 1 of a course are free previews: anyone, logged out included, can open them once the course is
Published. "Lesson 1" is the first lesson in course order (sections by order, then lessons by order); "lab 1" is the
first lab attached to the course (its section's order, then its own order; labs not in a section come last). A
course with no lab gets only the lesson. Equal `order` values are broken by id (imports never write ties).

The flag lives on the shared lesson/lab row, so a first lesson that another course also uses is a preview there too
(it is free in one course already). The rule only ever turns flags on: previews set by hand stay.

Used by the `set_free_previews` admin script, the content importer and `set_course_price_and_publish`.
"""

from dataclasses import dataclass, field

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.course import Course, Section, SectionLesson
from app.models.lab import CourseLabAttachment


@dataclass
class PreviewPlan:
    """What the rule found for one course. `changes` lists what was (or would be) switched on."""

    lesson: object | None = None  # Lesson
    lab: object | None = None  # Lab
    changes: list[str] = field(default_factory=list)
    other_previews: list[str] = field(default_factory=list)


def first_items(course: Course):
    """(first lesson, first lab) in course order; either may be None. Needs sections -> lesson_links -> lesson and
    lab_attachments -> lab loaded."""
    sections = sorted(course.sections, key=lambda s: (s.order, str(s.id)))
    lesson = None
    for section in sections:
        links = sorted(section.lesson_links, key=lambda ln: (ln.order, str(ln.id)))
        if links:
            lesson = links[0].lesson
            break
    position = {s.id: i for i, s in enumerate(sections)}
    attachments = sorted(
        course.lab_attachments,
        key=lambda a: (position.get(a.section_id, len(sections)), a.order, str(a.id)),
    )
    lab = attachments[0].lab if attachments else None
    return lesson, lab


def preview_load_options():
    """Loader options ensure_free_previews needs on a Course query."""
    return (
        selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson),
        selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
    )


def ensure_free_previews(course: Course) -> PreviewPlan:
    """Switches on is_preview for the course's lesson 1 and lab 1 (in the session; the caller commits or rolls
    back). Returns what changed and which other items were already previews."""
    plan = PreviewPlan()
    plan.lesson, plan.lab = first_items(course)
    if plan.lesson is not None and not plan.lesson.is_preview:
        plan.lesson.is_preview = True
        plan.changes.append(f"lesson 1 {plan.lesson.title!r} -> free preview")
    if plan.lab is not None and not plan.lab.is_preview:
        plan.lab.is_preview = True
        plan.changes.append(f"lab 1 {plan.lab.title!r} -> free preview")
    for section in course.sections:
        for link in section.lesson_links:
            if link.lesson.is_preview and link.lesson is not plan.lesson:
                plan.other_previews.append(f"lesson {link.lesson.title!r}")
    for attachment in course.lab_attachments:
        if attachment.lab.is_preview and attachment.lab is not plan.lab:
            plan.other_previews.append(f"lab {attachment.lab.title!r}")
    return plan


async def shared_with(db, course: Course, lesson, lab) -> list[str]:
    """Other courses that use the same lesson or lab row (the flag applies there too)."""
    notes = []
    if lesson is not None:
        rows = (await db.execute(
            select(Course.slug).join(Section, Section.course_id == Course.id)
            .join(SectionLesson, SectionLesson.section_id == Section.id)
            .where(SectionLesson.lesson_id == lesson.id, Course.id != course.id).distinct()
        )).scalars().all()
        if rows:
            notes.append(f"lesson 1 is shared with: {', '.join(sorted(rows))}")
    if lab is not None:
        rows = (await db.execute(
            select(Course.slug).join(CourseLabAttachment, CourseLabAttachment.course_id == Course.id)
            .where(CourseLabAttachment.lab_id == lab.id, Course.id != course.id).distinct()
        )).scalars().all()
        if rows:
            notes.append(f"lab 1 is shared with: {', '.join(sorted(rows))}")
    return notes


async def ensure_free_previews_for(db, course_id) -> PreviewPlan | None:
    """Loads the course with what the rule needs and applies it (no commit)."""
    # populate_existing: the caller may have changed sections or links in this session (autoflush writes them first)
    course = await db.scalar(
        select(Course).where(Course.id == course_id).options(*preview_load_options())
        .execution_options(populate_existing=True)
    )
    if course is None:
        return None
    return ensure_free_previews(course)
