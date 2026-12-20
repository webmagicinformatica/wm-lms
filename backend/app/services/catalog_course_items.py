from uuid import UUID

from app.models.certification import CertificationCourse
from app.models.learning_path import LearningPathCourse
from app.schemas.course import CourseCatalogItem
from app.schemas.learning_path import LearningPathCourseCatalogItem
from app.services.course_progress import ItemCounts


def path_course_item(
    item: LearningPathCourse | CertificationCourse, completed: ItemCounts | None
) -> LearningPathCourseCatalogItem:
    """A course as listed on a learning path or certification page: catalog
    fields plus stage label, quiz/lab counts, certificate flag and its first
    free-preview lesson. Needs sections->lesson/quiz links and
    lab_attachments loaded."""
    course = item.course
    base = CourseCatalogItem.from_course(course, completed=completed)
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
        **base.model_dump(exclude={"lab_count", "quiz_count"}),
        stage=item.stage,
        quiz_count=len(quiz_ids),
        lab_count=0 if base.coming_soon else len(course.lab_attachments),
        certificate_enabled=course.certificate_enabled,
        preview_lesson_id=preview_lesson_id,
    )
