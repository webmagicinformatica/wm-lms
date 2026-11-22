from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.certification import CertificationCourse
from app.models.course import Section, SectionLesson
from app.models.learning_path import LearningPathCourse
from app.models.lesson_progress import LessonProgress
from app.schemas.course import CourseCatalogItem
from app.schemas.learning_path import LearningPathCourseCatalogItem


def path_course_item(
    item: LearningPathCourse | CertificationCourse, completed_lesson_count: int | None
) -> LearningPathCourseCatalogItem:
    """A course as listed on a learning path or certification page: catalog
    fields plus stage label, quiz/lab counts, certificate flag and its first
    free-preview lesson. Needs sections->lesson/quiz links and
    lab_attachments loaded."""
    course = item.course
    base = CourseCatalogItem.from_course(course, completed_lesson_count=completed_lesson_count)
    preview_lesson_id = None
    quiz_ids: set[UUID] = set()
    if not base.coming_soon:
        for section in sorted(course.sections, key=lambda sec: sec.order):
            quiz_ids.update(link.quiz.id for link in section.quiz_links)
            if preview_lesson_id is None:
                for link in sorted(section.lesson_links, key=lambda ln: ln.order):
                    if link.lesson.is_preview:
                        preview_lesson_id = link.lesson.id
                        break
    return LearningPathCourseCatalogItem(
        **base.model_dump(exclude={"lab_count"}),
        stage=item.stage,
        quiz_count=len(quiz_ids),
        lab_count=0 if base.coming_soon else len(course.lab_attachments),
        certificate_enabled=course.certificate_enabled,
        preview_lesson_id=preview_lesson_id,
    )


async def completed_lesson_counts(db: AsyncSession, user_id: UUID, course_ids: list[UUID]) -> dict[UUID, int]:
    """Distinct lessons the user has completed, per course."""
    if not course_ids:
        return {}
    rows = (
        await db.execute(
            select(Section.course_id, func.count(func.distinct(LessonProgress.lesson_id)))
            .select_from(LessonProgress)
            .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
            .join(Section, Section.id == SectionLesson.section_id)
            .where(LessonProgress.user_id == user_id, Section.course_id.in_(course_ids))
            .group_by(Section.course_id)
        )
    ).all()
    return {course_id: count for course_id, count in rows}
