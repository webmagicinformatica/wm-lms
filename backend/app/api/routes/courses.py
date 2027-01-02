import uuid
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role, ensure_course_owner_or_admin
from app.core.slugify import slugify
from app.core.pagination import PageParams, paginate_scalars
from app.database import get_db
from app.schemas.pagination import Page
from app.models.cart_item import CartItem
from app.models.certificate import Certificate
from app.models.certification import Certification, CertificationCourse
from app.models.course import (
    Course,
    CourseStatus,
    Lesson,
    Quiz,
    Section,
    SectionLesson,
    SectionQuiz,
)
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.event import Event
from app.models.lab import CourseLabAttachment, Lab
from app.models.learning_path import LearningPath, LearningPathCourse
from app.models.lesson_progress import LessonProgress
from app.models.order import Order, OrderCourse
from app.models.classroom import Classroom, ClassroomCourse
from app.models.community import CommunityPost
from app.models.reference_document import CourseReferenceDocAttachment, ReferenceDocument
from app.models.user import Role, User
from app.api.routes.content import _autofill_lab_duration, _autofill_lesson_duration
from app.services.taxonomy import create_mixed_tools, get_or_create_tags, update_mixed_tools
from app.services.notifications import maybe_announce_new_course
from app.schemas.analytics import (
    CourseAnalytics,
    LessonCompletionRow,
    RecentEnrollment,
    SourceBreakdown,
    StudentLeaderboardRow,
)
from app.schemas.course import (
    CourseCreate,
    CourseDetailRead,
    CourseRead,
    CourseUpdate,
    LessonAttachCreate,
    LessonCreate,
    LessonRead,
    ReorderItem,
    SectionContentReorderItem,
    SectionCreate,
    SectionRead,
    SectionUpdate,
)
from app.schemas.lab import LabAttachCreate, LabCreate, LabRead
from app.schemas.quiz import AttachedQuizRead, QuizAttachCreate, QuizCreate
from app.schemas.reference_document import (
    ReferenceDocAttachCreate,
    ReferenceDocumentCreate,
    ReferenceDocumentRead,
)
from app.services.course_progress import ItemCounts, completed_counts_by_user, course_totals
from app.services.course_progress import percent as progress_percent

router = APIRouter(prefix="/api", tags=["courses"])

COURSE_DETAIL_OPTIONS = (
    selectinload(Course.sections)
    .selectinload(Section.lesson_links)
    .selectinload(SectionLesson.lesson),
    selectinload(Course.sections)
    .selectinload(Section.quiz_links)
    .selectinload(SectionQuiz.quiz)
    .selectinload(Quiz.questions),
    selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
    selectinload(Course.reference_doc_attachments).selectinload(
        CourseReferenceDocAttachment.reference_document
    ),
    selectinload(Course.category),
    selectinload(Course.tags),
    selectinload(Course.tools),
)


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "course"
    slug = base
    while await db.scalar(select(Course).where(Course.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_course_or_404(db: AsyncSession, course_id: UUID) -> Course:
    course = await db.get(Course, course_id, options=COURSE_DETAIL_OPTIONS)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return course


async def _get_owned_course(db: AsyncSession, course_id: UUID, user: User) -> Course:
    course = await _get_course_or_404(db, course_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    return course


async def _get_section_with_course(db: AsyncSession, section_id: UUID) -> tuple[Section, Course]:
    section = await db.get(Section, section_id)
    if section is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Section not found")
    course = await db.get(Course, section.course_id)
    return section, course


# --- Courses ---


@router.post("/courses", response_model=CourseRead, status_code=status.HTTP_201_CREATED)
async def create_course(
    payload: CourseCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Course:
    instructor_id = user.id
    if user.role == Role.ADMIN and payload.instructor_id is not None:
        instructor_id = payload.instructor_id

    slug = payload.slug or await _unique_slug(db, payload.title)
    tags = await get_or_create_tags(db, payload.tag_names)
    tools = await create_mixed_tools(db, payload.tool_names, payload.cert_names)

    course = Course(
        title=payload.title,
        slug=slug,
        description=payload.description,
        thumbnail_url=payload.thumbnail_url,
        price=payload.price,
        currency=payload.currency,
        instructor_id=instructor_id,
        category_id=payload.category_id,
        tags=tags,
        tools=tools,
        included_in_subscription=payload.included_in_subscription,
        certificate_enabled=payload.certificate_enabled,
        highlights=payload.highlights,
        includes=payload.includes,
        who_this_is_for=payload.who_this_is_for,
        prerequisites=payload.prerequisites,
        learning_outcomes=payload.learning_outcomes,
    )
    db.add(course)
    await db.commit()
    await db.refresh(course, attribute_names=["category", "tags", "tools"])
    maybe_announce_new_course(course)
    return course


@router.get("/courses", response_model=list[CourseRead])
async def list_courses(
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[Course]:
    query = (
        select(Course)
        .order_by(Course.created_at.desc())
        .options(selectinload(Course.category), selectinload(Course.tags), selectinload(Course.tools))
    )
    if user.role == Role.INSTRUCTOR:
        query = query.where(Course.instructor_id == user.id)
    return list(await db.scalars(query))


@router.get("/admin/courses", response_model=Page[CourseRead])
async def list_courses_admin_paged(
    page_params: PageParams = Depends(),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Page[CourseRead]:
    """Paginated admin "All Courses" table. /courses (unpaginated, also
    instructor-scoped) stays for pickers and the instructor dashboard."""
    query = (
        select(Course)
        .order_by(Course.created_at.desc(), Course.id)
        .options(selectinload(Course.category), selectinload(Course.tags), selectinload(Course.tools))
    )
    courses, total = await paginate_scalars(db, query, page_params)
    return Page[CourseRead](
        items=[CourseRead.model_validate(c) for c in courses],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
    )


@router.get("/courses/{course_id}", response_model=CourseDetailRead)
async def get_course(
    course_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> CourseDetailRead:
    course = await _get_owned_course(db, course_id, user)
    return CourseDetailRead.from_course(course)


@router.get("/courses/{course_id}/analytics", response_model=CourseAnalytics)
async def get_course_analytics(
    course_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> CourseAnalytics:
    course = await db.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    ensure_course_owner_or_admin(user, course.instructor_id)

    total_enrollments = await db.scalar(
        select(func.count(Enrollment.id)).where(Enrollment.course_id == course_id)
    ) or 0
    active_enrollment_rows = (
        await db.execute(
            select(Enrollment.user_id, Enrollment.enrolled_at, Enrollment.source).where(
                Enrollment.course_id == course_id, Enrollment.status == EnrollmentStatus.ACTIVE
            )
        )
    ).all()
    active_user_ids = [row[0] for row in active_enrollment_rows]
    enrolled_at_by_user = {row[0]: row[1] for row in active_enrollment_rows}
    active_enrollments = len(active_user_ids)

    source_counts: dict[str, int] = {}
    for _user_id, _enrolled_at, source in active_enrollment_rows:
        source_counts[source.value] = source_counts.get(source.value, 0) + 1

    lessons = (
        await db.execute(
            select(Lesson.id, Lesson.title)
            .join(SectionLesson, SectionLesson.lesson_id == Lesson.id)
            .join(Section, Section.id == SectionLesson.section_id)
            .where(Section.course_id == course_id)
            .order_by(Section.order, SectionLesson.order)
        )
    ).all()
    # A lesson linked into two sections comes back twice; keep the first
    # (course-order) occurrence so totals and per-lesson rows count it once.
    unique_lessons: dict[UUID, str] = {}
    for lesson_id, title in lessons:
        unique_lessons.setdefault(lesson_id, title)
    lessons = list(unique_lessons.items())

    course_items = (await course_totals(db, [course_id])).get(course_id, ItemCounts())
    total_items = course_items.total
    completion_by_lesson: dict[UUID, int] = {}
    completed_by_user: dict[UUID, int] = {}
    items_done_by_user: dict[UUID, int] = {}
    if active_user_ids:
        completion_rows = await db.execute(
            select(LessonProgress.lesson_id, func.count(func.distinct(LessonProgress.user_id)))
            .select_from(LessonProgress)
            .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
            .join(Section, Section.id == SectionLesson.section_id)
            .where(Section.course_id == course_id, LessonProgress.user_id.in_(active_user_ids))
            .group_by(LessonProgress.lesson_id)
        )
        completion_by_lesson = dict(completion_rows.all())

        # P10-25: "completed the course" means every lesson, lab and quiz (services/course_progress.py).
        items_by_user = await completed_counts_by_user(db, course_id, active_user_ids)
        completed_by_user = {uid: counts.lessons for uid, counts in items_by_user.items()}
        items_done_by_user = {uid: counts.total for uid, counts in items_by_user.items()}

    students_completed = sum(
        1
        for uid in active_user_ids
        if total_items > 0 and items_done_by_user.get(uid, 0) >= total_items
    )
    completion_rate_percent = (
        round(students_completed / active_enrollments * 100, 1) if active_enrollments else 0.0
    )

    at_risk_cutoff = datetime.now(timezone.utc) - timedelta(days=14)
    at_risk_students = sum(
        1
        for uid in active_user_ids
        if enrolled_at_by_user[uid] <= at_risk_cutoff and items_done_by_user.get(uid, 0) == 0
    )

    top_student_ids = sorted(
        active_user_ids, key=lambda uid: items_done_by_user.get(uid, 0), reverse=True
    )[:10]
    top_student_users: dict[UUID, tuple[str, str]] = {}
    if top_student_ids:
        rows = await db.execute(select(User.id, User.name, User.email).where(User.id.in_(top_student_ids)))
        top_student_users = {row[0]: (row[1], row[2]) for row in rows.all()}

    recent_rows = (
        await db.execute(
            select(Enrollment.enrolled_at, Enrollment.source, User.name, User.email)
            .join(User, User.id == Enrollment.user_id)
            .where(Enrollment.course_id == course_id)
            .order_by(Enrollment.enrolled_at.desc())
            .limit(10)
        )
    ).all()

    return CourseAnalytics(
        course_id=course.id,
        course_title=course.title,
        total_enrollments=total_enrollments,
        active_enrollments=active_enrollments,
        students_completed=students_completed,
        completion_rate_percent=completion_rate_percent,
        at_risk_students=at_risk_students,
        by_source=[SourceBreakdown(source=source, count=count) for source, count in source_counts.items()],
        top_students=[
            StudentLeaderboardRow(
                user_name=top_student_users[uid][0],
                user_email=top_student_users[uid][1],
                lessons_completed=completed_by_user.get(uid, 0),
                completion_rate_percent=progress_percent(items_done_by_user.get(uid, 0), total_items),
                enrolled_at=enrolled_at_by_user[uid],
            )
            for uid in top_student_ids
        ],
        per_lesson_completion=[
            LessonCompletionRow(
                lesson_id=lesson_id,
                lesson_title=title,
                completion_count=completion_by_lesson.get(lesson_id, 0),
                completion_rate_percent=(
                    round(completion_by_lesson.get(lesson_id, 0) / active_enrollments * 100, 1)
                    if active_enrollments
                    else 0.0
                ),
            )
            for lesson_id, title in lessons
        ],
        recent_enrollments=[
            RecentEnrollment(
                user_name=row[2],
                user_email=row[3],
                enrolled_at=row[0],
                source=row[1].value,
            )
            for row in recent_rows
        ],
    )


@router.patch("/courses/{course_id}", response_model=CourseRead)
async def update_course(
    course_id: UUID,
    payload: CourseUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Course:
    course = await _get_owned_course(db, course_id, user)
    updates = payload.model_dump(exclude_unset=True)

    tag_names = updates.pop("tag_names", None)
    tool_names = updates.pop("tool_names", None)
    cert_names = updates.pop("cert_names", None)
    if updates.get("slug") and updates["slug"] != course.slug:
        taken = await db.scalar(select(Course.id).where(Course.slug == updates["slug"], Course.id != course.id))
        if taken:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"The URL “/courses/{updates['slug']}” is already used by another course. Choose a different one.",
            )
    for field, value in updates.items():
        setattr(course, field, value)
    if tag_names is not None:
        course.tags = await get_or_create_tags(db, tag_names)
    merged_tools = await update_mixed_tools(db, course.tools, tool_names, cert_names)
    if merged_tools is not None:
        course.tools = merged_tools
    await db.commit()
    await db.refresh(course, attribute_names=["category", "tags", "tools"])
    maybe_announce_new_course(course)
    return course


async def _ensure_course_deletable(db: AsyncSession, course_id: UUID) -> None:
    """Courses can be referenced by classrooms/learning paths (topic or
    career-track kind)/certifications (as bundle members), by
    enrollments/orders (once anyone's bought or enrolled), by events, and by
    issued completion certificates -- none of those cascade-delete, so check
    first and raise a clean 409 instead of letting the FK constraint crash
    with a raw 500."""
    blockers: list[str] = []

    classroom_titles = list(
        await db.scalars(
            select(Classroom.title)
            .join(ClassroomCourse, ClassroomCourse.classroom_id == Classroom.id)
            .where(ClassroomCourse.course_id == course_id)
        )
    )
    if classroom_titles:
        blockers.append(f"classroom(s): {', '.join(classroom_titles)}")

    path_titles = list(
        await db.scalars(
            select(LearningPath.title)
            .join(LearningPathCourse, LearningPathCourse.learning_path_id == LearningPath.id)
            .where(LearningPathCourse.course_id == course_id)
        )
    )
    if path_titles:
        blockers.append(f"learning path(s): {', '.join(path_titles)}")

    certification_titles = list(
        await db.scalars(
            select(Certification.title)
            .join(CertificationCourse, CertificationCourse.certification_id == Certification.id)
            .where(CertificationCourse.course_id == course_id)
        )
    )
    if certification_titles:
        blockers.append(f"certification(s): {', '.join(certification_titles)}")

    enrollment_count = await db.scalar(
        select(func.count(Enrollment.id)).where(Enrollment.course_id == course_id)
    )
    if enrollment_count:
        blockers.append(f"{enrollment_count} enrollment(s)")

    order_count = await db.scalar(select(func.count(Order.id)).where(Order.course_id == course_id)) or 0
    # Career path orders that include this course (CP-01).
    order_count += await db.scalar(
        select(func.count()).select_from(OrderCourse).where(OrderCourse.course_id == course_id)
    ) or 0
    if order_count:
        blockers.append(f"{order_count} order(s)")

    event_count = await db.scalar(
        select(func.count(Event.id)).where(Event.course_id == course_id)
    )
    if event_count:
        blockers.append(f"{event_count} event(s)")

    certificate_count = await db.scalar(
        select(func.count(Certificate.id)).where(Certificate.course_id == course_id)
    )
    if certificate_count:
        blockers.append(f"{certificate_count} issued certificate(s)")

    cart_item_count = await db.scalar(
        select(func.count(CartItem.id)).where(CartItem.course_id == course_id)
    )
    if cart_item_count:
        blockers.append(f"{cart_item_count} cart item(s)")

    post_count = await db.scalar(
        select(func.count(CommunityPost.id)).where(CommunityPost.course_id == course_id)
    )
    if post_count:
        blockers.append(f"{post_count} discussion post(s) (remove them in Admin > Community)")

    if blockers:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete: this course is still referenced by {'; '.join(blockers)}. Remove it from those first.",
        )


@router.delete("/courses/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(
    course_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    course = await _get_owned_course(db, course_id, user)
    if course.status != CourseStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only draft courses can be deleted",
        )
    await _ensure_course_deletable(db, course_id)
    await db.delete(course)
    try:
        await db.commit()
    except IntegrityError as exc:
        # Safety net for references the check above doesn't know about yet:
        # a clear 409 instead of a 500 (seen 28 Nov with discussion posts).
        await db.rollback()
        table = getattr(getattr(exc.orig, "__cause__", None), "table_name", None) or "another record"
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete: this course is still used by {table}. Remove those references first.",
        ) from exc


# --- Sections ---


@router.post(
    "/courses/{course_id}/sections", response_model=SectionRead, status_code=status.HTTP_201_CREATED
)
async def create_section(
    course_id: UUID,
    payload: SectionCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Section:
    course = await _get_owned_course(db, course_id, user)
    section = Section(course_id=course.id, title=payload.title, order=payload.order)
    db.add(section)
    await db.commit()
    await db.refresh(section)
    return section


@router.patch("/sections/{section_id}", response_model=SectionRead)
async def update_section(
    section_id: UUID,
    payload: SectionUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Section:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(section, field, value)
    await db.commit()
    await db.refresh(section)
    return section


@router.delete("/sections/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_section(
    section_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    # Labs placed in this section stay attached to the course, just without a
    # section (deleting used to crash on this foreign key).
    await db.execute(
        update(CourseLabAttachment).where(CourseLabAttachment.section_id == section_id).values(section_id=None)
    )
    await db.delete(section)
    await db.commit()


@router.patch("/courses/{course_id}/sections/reorder", status_code=status.HTTP_204_NO_CONTENT)
async def reorder_sections(
    course_id: UUID,
    items: list[ReorderItem],
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    await _get_owned_course(db, course_id, user)
    for item in items:
        section = await db.get(Section, item.id)
        if section is not None and section.course_id == course_id:
            section.order = item.order
    await db.commit()


# --- Lessons ---
# Lesson is standalone, reusable content. "Create" below creates the content
# and attaches it to this section in one step (the common case). "Attach"
# reuses an existing Lesson from the instructor's library. Both the update
# and outright-delete of the underlying content live in api/routes/content.py
# — deleting here only detaches it from this section.


@router.post(
    "/sections/{section_id}/lessons", response_model=LessonRead, status_code=status.HTTP_201_CREATED
)
async def create_lesson(
    section_id: UUID,
    payload: LessonCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lesson:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    data = payload.model_dump(exclude={"order"})
    lesson = Lesson(instructor_id=user.id, **data)
    await _autofill_lesson_duration(lesson)
    db.add(lesson)
    await db.flush()
    db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=payload.order))
    await db.commit()
    await db.refresh(lesson)
    return lesson


@router.post(
    "/sections/{section_id}/lessons/attach", response_model=LessonRead, status_code=status.HTTP_201_CREATED
)
async def attach_lesson(
    section_id: UUID,
    payload: LessonAttachCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lesson:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    lesson = await db.get(Lesson, payload.lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    ensure_course_owner_or_admin(user, lesson.instructor_id)

    existing = await db.scalar(
        select(SectionLesson).where(
            SectionLesson.section_id == section_id, SectionLesson.lesson_id == lesson.id
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="This lesson is already attached to this section"
        )

    db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=payload.order))
    await db.commit()
    await db.refresh(lesson)
    return lesson


@router.delete("/sections/{section_id}/lessons/{lesson_id}", status_code=status.HTTP_204_NO_CONTENT)
async def detach_lesson(
    section_id: UUID,
    lesson_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    link = await db.scalar(
        select(SectionLesson).where(
            SectionLesson.section_id == section_id, SectionLesson.lesson_id == lesson_id
        )
    )
    if link is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not attached here")
    await db.delete(link)
    await db.commit()


@router.patch("/sections/{section_id}/lessons/reorder", status_code=status.HTTP_204_NO_CONTENT)
async def reorder_lessons(
    section_id: UUID,
    items: list[ReorderItem],
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    for item in items:
        link = await db.scalar(
            select(SectionLesson).where(
                SectionLesson.section_id == section_id, SectionLesson.lesson_id == item.id
            )
        )
        if link is not None:
            link.order = item.order
    await db.commit()


# --- Quizzes ---
# Same standalone-content, section-scoped pattern as Lessons above. Editing
# a quiz's questions happens on the content-library routes (api/routes/
# content.py) -- these routes only create/attach/detach/reorder.


@router.post(
    "/sections/{section_id}/quizzes", response_model=AttachedQuizRead, status_code=status.HTTP_201_CREATED
)
async def create_quiz(
    section_id: UUID,
    payload: QuizCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> AttachedQuizRead:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    data = payload.model_dump(exclude={"order"})
    quiz = Quiz(instructor_id=user.id, **data)
    db.add(quiz)
    await db.flush()
    link = SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=payload.order)
    db.add(link)
    await db.commit()
    await db.refresh(quiz, attribute_names=["questions"])
    link.quiz = quiz
    return AttachedQuizRead.from_attachment(link)


@router.post(
    "/sections/{section_id}/quizzes/attach",
    response_model=AttachedQuizRead,
    status_code=status.HTTP_201_CREATED,
)
async def attach_quiz(
    section_id: UUID,
    payload: QuizAttachCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> AttachedQuizRead:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    quiz = await db.get(Quiz, payload.quiz_id, options=(selectinload(Quiz.questions),))
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    ensure_course_owner_or_admin(user, quiz.instructor_id)

    existing = await db.scalar(
        select(SectionQuiz).where(
            SectionQuiz.section_id == section_id, SectionQuiz.quiz_id == quiz.id
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="This quiz is already attached to this section"
        )

    link = SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=payload.order)
    db.add(link)
    await db.commit()
    link.quiz = quiz
    return AttachedQuizRead.from_attachment(link)


@router.delete("/sections/{section_id}/quizzes/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
async def detach_quiz(
    section_id: UUID,
    quiz_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    link = await db.scalar(
        select(SectionQuiz).where(SectionQuiz.section_id == section_id, SectionQuiz.quiz_id == quiz_id)
    )
    if link is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not attached here")
    await db.delete(link)
    await db.commit()


@router.patch("/sections/{section_id}/quizzes/reorder", status_code=status.HTTP_204_NO_CONTENT)
async def reorder_quizzes(
    section_id: UUID,
    items: list[ReorderItem],
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    for item in items:
        link = await db.scalar(
            select(SectionQuiz).where(
                SectionQuiz.section_id == section_id, SectionQuiz.quiz_id == item.id
            )
        )
        if link is not None:
            link.order = item.order
    await db.commit()


@router.patch("/sections/{section_id}/contents/reorder", status_code=status.HTTP_204_NO_CONTENT)
async def reorder_section_contents(
    section_id: UUID,
    items: list[SectionContentReorderItem],
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Sets the order of a section's lessons, quizzes and labs together, in
    one transaction. Lessons, quizzes and labs share one order space within a
    section (see frontend lib/curriculum.ts sectionEntries), so the
    per-type reorder routes above would collapse the interleaving; the
    course editor uses this instead."""
    section, course = await _get_section_with_course(db, section_id)
    ensure_course_owner_or_admin(user, course.instructor_id)
    for item in items:
        if item.kind == "lesson":
            link = await db.scalar(
                select(SectionLesson).where(
                    SectionLesson.section_id == section_id, SectionLesson.lesson_id == item.id
                )
            )
        elif item.kind == "quiz":
            link = await db.scalar(
                select(SectionQuiz).where(SectionQuiz.section_id == section_id, SectionQuiz.quiz_id == item.id)
            )
        else:
            link = await db.scalar(
                select(CourseLabAttachment).where(
                    CourseLabAttachment.course_id == course.id,
                    CourseLabAttachment.section_id == section_id,
                    CourseLabAttachment.lab_id == item.id,
                )
            )
        if link is not None:
            link.order = item.order
    await db.commit()


# --- Labs ---
# Same standalone-content pattern as Lessons above.


@router.post("/courses/{course_id}/labs", response_model=LabRead, status_code=status.HTTP_201_CREATED)
async def create_lab(
    course_id: UUID,
    payload: LabCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lab:
    course = await _get_owned_course(db, course_id, user)
    data = payload.model_dump(exclude={"order", "section_id"})
    lab = Lab(instructor_id=user.id, **data)
    await _autofill_lab_duration(lab)
    db.add(lab)
    await db.flush()
    db.add(
        CourseLabAttachment(
            course_id=course.id, section_id=payload.section_id, lab_id=lab.id, order=payload.order
        )
    )
    await db.commit()
    await db.refresh(lab)
    return lab


@router.post(
    "/courses/{course_id}/labs/attach", response_model=LabRead, status_code=status.HTTP_201_CREATED
)
async def attach_lab(
    course_id: UUID,
    payload: LabAttachCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lab:
    course = await _get_owned_course(db, course_id, user)
    lab = await db.get(Lab, payload.lab_id)
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    ensure_course_owner_or_admin(user, lab.instructor_id)

    existing = await db.scalar(
        select(CourseLabAttachment).where(
            CourseLabAttachment.course_id == course_id, CourseLabAttachment.lab_id == lab.id
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="This lab is already attached to this course"
        )

    db.add(
        CourseLabAttachment(
            course_id=course.id, section_id=payload.section_id, lab_id=lab.id, order=payload.order
        )
    )
    await db.commit()
    await db.refresh(lab)
    return lab


@router.delete("/courses/{course_id}/labs/{lab_id}", status_code=status.HTTP_204_NO_CONTENT)
async def detach_lab(
    course_id: UUID,
    lab_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    course = await _get_owned_course(db, course_id, user)
    link = await db.scalar(
        select(CourseLabAttachment).where(
            CourseLabAttachment.course_id == course.id, CourseLabAttachment.lab_id == lab_id
        )
    )
    if link is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not attached here")
    await db.delete(link)
    await db.commit()


# --- Reference documents ---
# Same standalone-content pattern as Lessons/Labs above.


@router.post(
    "/courses/{course_id}/reference-docs",
    response_model=ReferenceDocumentRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_reference_doc(
    course_id: UUID,
    payload: ReferenceDocumentCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> ReferenceDocument:
    course = await _get_owned_course(db, course_id, user)
    data = payload.model_dump(exclude={"order", "section_id"})
    doc = ReferenceDocument(instructor_id=user.id, **data)
    db.add(doc)
    await db.flush()
    db.add(
        CourseReferenceDocAttachment(
            course_id=course.id,
            section_id=payload.section_id,
            reference_document_id=doc.id,
            order=payload.order,
        )
    )
    await db.commit()
    await db.refresh(doc)
    return doc


@router.post(
    "/courses/{course_id}/reference-docs/attach",
    response_model=ReferenceDocumentRead,
    status_code=status.HTTP_201_CREATED,
)
async def attach_reference_doc(
    course_id: UUID,
    payload: ReferenceDocAttachCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> ReferenceDocument:
    course = await _get_owned_course(db, course_id, user)
    doc = await db.get(ReferenceDocument, payload.reference_document_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference document not found")
    ensure_course_owner_or_admin(user, doc.instructor_id)

    existing = await db.scalar(
        select(CourseReferenceDocAttachment).where(
            CourseReferenceDocAttachment.course_id == course_id,
            CourseReferenceDocAttachment.reference_document_id == doc.id,
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This document is already attached to this course",
        )

    db.add(
        CourseReferenceDocAttachment(
            course_id=course.id,
            section_id=payload.section_id,
            reference_document_id=doc.id,
            order=payload.order,
        )
    )
    await db.commit()
    await db.refresh(doc)
    return doc


@router.delete("/courses/{course_id}/reference-docs/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def detach_reference_doc(
    course_id: UUID,
    doc_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    course = await _get_owned_course(db, course_id, user)
    link = await db.scalar(
        select(CourseReferenceDocAttachment).where(
            CourseReferenceDocAttachment.course_id == course.id,
            CourseReferenceDocAttachment.reference_document_id == doc_id,
        )
    )
    if link is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not attached here")
    await db.delete(link)
    await db.commit()
