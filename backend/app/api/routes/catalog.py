from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import (
    authorize_lab_access,
    authorize_lesson_access,
    courses_hidden,
    has_active_subscription,
    has_course_access,
)
from app.core.deps import get_current_user, get_current_user_optional
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.database import get_db
from app.services.site_features import require_feature
from app.models.catalog_settings import CatalogSettings
from app.models.course import (
    Course,
    CourseStatus,
    Lesson,
    Quiz,
    Section,
    SectionLesson,
    SectionQuiz,
)
from app.models.lab import CourseLabAttachment, Lab
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_note import LessonNote
from app.models.lab_checklist import LabChecklist
from app.models.lab_progress import LabProgress
from app.models.lesson_progress import LessonProgress
from app.models.lesson_rating import LessonRating
from app.models.quiz_attempt import QuizAttempt
from app.models.reference_document import CourseReferenceDocAttachment
from app.models.user import Role, User
from app.schemas.achievement import AchievementStudentRead
from app.schemas.certificate import CertificateRead
from app.schemas.course import (
    CourseCatalogDetail,
    CourseCatalogItem,
    CourseCatalogListResponse,
    LessonPublicRead,
)
from app.schemas.lab import LabChecklistRead, LabChecklistUpdate, LabPublicRead
from app.schemas.lesson_bookmark import LessonBookmarkRead, LessonBookmarkUpdate
from app.schemas.lesson_note import LessonNoteRead, LessonNoteUpdate
from app.schemas.lesson_progress import LessonProgressRead, LessonProgressUpdate
from app.schemas.lesson_rating import (
    LessonRatingRead,
    LessonRatingSubmit,
    LessonRatingSummary,
)
from app.schemas.milestone import MilestoneStudentRead
from app.schemas.quiz import (
    QuizAttemptRead,
    QuizPublicRead,
    QuizQuestionCheckRequest,
    QuizQuestionPublicRead,
    QuizQuestionResult,
    QuizSubmitRequest,
    QuizSubmitResult,
)
from app.services.certificate import check_and_issue_for_course
from app.services.course_progress import completed_ids
from app.services.rewards import award_progress_rewards
from app.services.enrollment_stats import course_enrollment_counts
from app.services.enrollment import ensure_premium_enrollment
from app.services.notifications import touch_activity
from app.services.premium_notifications import course_progress_saved
from app.services.review_quality import review_problem
from app.services.quiz import (
    PASS_THRESHOLD,
    correct_answer_summary,
    grade_answer,
    strip_answer_key,
)

router = APIRouter(prefix="/api", tags=["catalog"])

CATALOG_DETAIL_OPTIONS = (
    selectinload(Course.instructor),
    selectinload(Course.category),
    selectinload(Course.tags),
    selectinload(Course.tools),
    selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson),
    selectinload(Course.sections)
    .selectinload(Section.quiz_links)
    .selectinload(SectionQuiz.quiz)
    .selectinload(Quiz.questions),
    selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
    selectinload(Course.reference_doc_attachments).selectinload(
        CourseReferenceDocAttachment.reference_document
    ),
)


async def _course_rating_map(
    db: AsyncSession, course_ids: list[UUID]
) -> dict[UUID, tuple[float | None, int]]:
    """course_id -> (average, count), rolled up from the per-lesson
    LessonRating rows attached anywhere in that course's sections."""
    if not course_ids:
        return {}
    rows = (
        await db.execute(
            select(Section.course_id, func.avg(LessonRating.rating), func.count(LessonRating.id))
            .select_from(LessonRating)
            .join(SectionLesson, SectionLesson.lesson_id == LessonRating.lesson_id)
            .join(Section, Section.id == SectionLesson.section_id)
            .where(Section.course_id.in_(course_ids))
            .group_by(Section.course_id)
        )
    ).all()
    return {
        course_id: (round(float(avg), 2) if avg is not None else None, count)
        for course_id, avg, count in rows
    }


@router.get("/catalog/courses", response_model=CourseCatalogListResponse, dependencies=[Depends(require_feature("courses"))])
async def list_catalog_courses(
    q: str | None = Query(default=None, description="Search by title"),
    category_id: UUID | None = Query(default=None),
    practice_labs: bool = Query(default=False, description="Only courses with in-browser practice labs"),
    page: int = Query(default=1, ge=1),
    page_size: int | None = Query(default=None, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> CourseCatalogListResponse:
    if page_size is None:
        settings = await db.scalar(select(CatalogSettings).limit(1))
        page_size = settings.courses_page_size if settings else 12

    filters = [Course.status == CourseStatus.PUBLISHED]
    if q:
        filters.append(Course.title.ilike(contains_pattern(q), escape=LIKE_ESCAPE))
    if category_id:
        filters.append(Course.category_id == category_id)
    has_practice_lab = Course.id.in_(
        select(CourseLabAttachment.course_id)
        .join(Lab, Lab.id == CourseLabAttachment.lab_id)
        .where(Lab.simulator.is_not(None))
    )
    if practice_labs:
        filters.append(has_practice_lab)

    total = await db.scalar(select(func.count()).select_from(Course).where(*filters))
    practice_lab_course_count = await db.scalar(
        select(func.count()).select_from(Course).where(Course.status == CourseStatus.PUBLISHED, has_practice_lab)
    )

    query = (
        select(Course)
        .where(*filters)
        .options(
            selectinload(Course.instructor),
            selectinload(Course.category),
            selectinload(Course.tags),
            selectinload(Course.tools),
            selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson),
            selectinload(Course.sections).selectinload(Section.quiz_links).selectinload(SectionQuiz.quiz),
            selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
        )
        .order_by(Course.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    courses = list(await db.scalars(query))
    rating_map = await _course_rating_map(db, [c.id for c in courses])
    enrolled = await course_enrollment_counts(db, [c.id for c in courses])
    return CourseCatalogListResponse(
        items=[
            CourseCatalogItem.from_course(c, *rating_map.get(c.id, (None, 0))).model_copy(
                update={"enrollment_count": enrolled.get(c.id, 0)}
            )
            for c in courses
        ],
        total=total or 0,
        page=page,
        page_size=page_size,
        practice_lab_course_count=practice_lab_course_count or 0,
    )


def _can_preview_unpublished(user: User | None, course: Course) -> bool:
    return user is not None and (
        user.role == Role.ADMIN or (user.role == Role.INSTRUCTOR and user.id == course.instructor_id)
    )


@router.get("/catalog/courses/{slug}", response_model=CourseCatalogDetail)
async def get_catalog_course(
    slug: str,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> CourseCatalogDetail:
    course = await db.scalar(
        select(Course).where(Course.slug == slug).options(*CATALOG_DETAIL_OPTIONS)
    )
    # Drafts/archived courses 404 for everyone except an ADMIN or the owning
    # INSTRUCTOR, so the course editor's Preview works before publishing.
    if course is None or (
        course.status not in (CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)
        and not _can_preview_unpublished(user, course)
    ):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    # P6-22: courses hidden from the site -> only people who already have the
    # course (enrolled, pass holders, its instructor, admins) can open its page.
    if await courses_hidden(db) and not (user is not None and await has_course_access(db, user, course)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    average_rating, rating_count = (await _course_rating_map(db, [course.id])).get(course.id, (None, 0))

    done = await completed_ids(db, user.id, course) if user is not None else None
    detail = CourseCatalogDetail.from_course(course, average_rating, rating_count, done)
    detail.enrollment_count = (await course_enrollment_counts(db, [course.id])).get(course.id, 0)
    return detail


@router.get("/lessons/{lesson_id}/content", response_model=LessonPublicRead)
async def get_lesson_content(
    lesson_id: UUID,
    course_id: UUID | None = Query(
        default=None, description="Which course's section this lesson is being viewed through"
    ),
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> LessonPublicRead:
    lesson = await db.get(Lesson, lesson_id, options=(selectinload(Lesson.resources),))
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    link = await authorize_lesson_access(db, lesson, course_id, user)
    await touch_activity(db, user)
    if user is not None and course_id is not None and user.role == Role.STUDENT:
        # A subscriber opening a lesson gets the course in My Learning (Phase 9a).
        course = await db.get(Course, course_id)
        if course is not None:
            await ensure_premium_enrollment(db, user, course)

    completed = False
    bookmarked = False
    if user is not None:
        completed = (
            await db.scalar(
                select(LessonProgress).where(
                    LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson_id
                )
            )
        ) is not None
        bookmarked = (
            await db.scalar(
                select(LessonBookmark).where(
                    LessonBookmark.user_id == user.id, LessonBookmark.lesson_id == lesson_id
                )
            )
        ) is not None

    return LessonPublicRead.from_lesson(
        lesson, order=link.order if link else 0, completed=completed, bookmarked=bookmarked
    )


@router.get("/labs/{lab_id}/content", response_model=LabPublicRead)
async def get_lab_content(
    lab_id: UUID,
    course_id: UUID | None = Query(
        default=None, description="Which course this lab is being viewed through"
    ),
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> LabPublicRead:
    lab = await db.get(Lab, lab_id, options=(selectinload(Lab.resources),))
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")

    link = await authorize_lab_access(db, lab, course_id, user)
    await touch_activity(db, user)

    completed = user is not None and (
        await db.scalar(select(LabProgress.id).where(LabProgress.lab_id == lab_id, LabProgress.user_id == user.id))
    ) is not None
    checklist = None
    if user is not None:
        row = await db.scalar(
            select(LabChecklist).where(LabChecklist.lab_id == lab_id, LabChecklist.user_id == user.id)
        )
        checklist = LabChecklistRead(steps=row.steps or [], cleanup=row.cleanup or []) if row else LabChecklistRead()
    return LabPublicRead.from_lab(
        lab,
        section_id=link.section_id if link else None,
        order=link.order if link else 0,
        completed=completed,
        checklist=checklist,
    )


@router.put("/labs/{lab_id}/checklist", response_model=LabChecklistRead)
async def set_lab_checklist(
    lab_id: UUID,
    payload: LabChecklistUpdate,
    course_id: UUID | None = Query(default=None, description="Which course this lab is being done through"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LabChecklistRead:
    """LU-02: save the learner's ticked steps and clean-up items (the whole list each time). Same access gate as
    the lab's content. Not progress: only PUT /labs/{id}/progress counts toward the course."""
    lab = await db.get(Lab, lab_id)
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    await authorize_lab_access(db, lab, course_id, user)
    steps = list(dict.fromkeys(payload.steps))
    cleanup = list(dict.fromkeys(payload.cleanup))
    # One row per (user, lab); two quick saves may race, so upsert.
    await db.execute(
        pg_insert(LabChecklist)
        .values(id=uuid4(), user_id=user.id, lab_id=lab_id, steps=steps, cleanup=cleanup, updated_at=datetime.now(timezone.utc))
        .on_conflict_do_update(
            constraint="uq_lab_checklists_user_lab",
            set_={"steps": steps, "cleanup": cleanup, "updated_at": datetime.now(timezone.utc)},
        )
    )
    await db.commit()
    return LabChecklistRead(steps=steps, cleanup=cleanup)


@router.get("/lessons/{lesson_id}/rating", response_model=LessonRatingSummary)
async def get_lesson_rating(
    lesson_id: UUID,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> LessonRatingSummary:
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    average, count = (
        await db.execute(
            select(func.avg(LessonRating.rating), func.count(LessonRating.id)).where(
                LessonRating.lesson_id == lesson_id
            )
        )
    ).one()

    my_rating = None
    if user is not None:
        row = await db.scalar(
            select(LessonRating).where(
                LessonRating.lesson_id == lesson_id, LessonRating.user_id == user.id
            )
        )
        if row is not None:
            my_rating = LessonRatingRead.model_validate(row)

    return LessonRatingSummary(
        average=round(float(average), 2) if average is not None else None,
        count=count or 0,
        my_rating=my_rating,
    )


@router.put("/lessons/{lesson_id}/rating", response_model=LessonRatingRead)
async def submit_lesson_rating(
    lesson_id: UUID,
    payload: LessonRatingSubmit,
    course_id: UUID | None = Query(
        default=None, description="Which course's section this lesson is being viewed through"
    ),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LessonRating:
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    # Must have legitimate access to the lesson's content to rate it -- same
    # gate as get_lesson_content (enrolled/preview/subscribed/owner/admin).
    await authorize_lesson_access(db, lesson, course_id, user)

    # Every rating needs a short written review (a few real words), so a
    # stray tap or "asdf" can't move a course's stars.
    problem = review_problem(payload.feedback)
    if problem:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=problem)
    feedback = " ".join((payload.feedback or "").split())

    existing = await db.scalar(
        select(LessonRating).where(
            LessonRating.lesson_id == lesson_id, LessonRating.user_id == user.id
        )
    )
    if existing is not None:
        existing.rating = payload.rating
        existing.feedback = feedback
        rating = existing
    else:
        rating = LessonRating(
            user_id=user.id, lesson_id=lesson_id, rating=payload.rating, feedback=feedback
        )
        db.add(rating)

    await db.commit()
    await db.refresh(rating)
    return rating


@router.put("/lessons/{lesson_id}/progress", response_model=LessonProgressRead)
async def set_lesson_progress(
    lesson_id: UUID,
    payload: LessonProgressUpdate,
    course_id: UUID | None = Query(
        default=None, description="Which course's section this lesson is being viewed through"
    ),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LessonProgressRead:
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    # Same access gate as rating/content -- only someone who can legitimately
    # view this lesson can mark it complete.
    await authorize_lesson_access(db, lesson, course_id, user)

    existing = await db.scalar(
        select(LessonProgress).where(
            LessonProgress.lesson_id == lesson_id, LessonProgress.user_id == user.id
        )
    )
    if payload.completed:
        if existing is None:
            db.add(LessonProgress(user_id=user.id, lesson_id=lesson_id))
    elif existing is not None:
        await db.delete(existing)

    await db.commit()
    issued_certificates, awarded_milestones = (
        await _after_item_done(db, user, course_id) if payload.completed and course_id is not None else ([], [])
    )
    return LessonProgressRead(
        completed=payload.completed,
        certificates_issued=[CertificateRead.from_certificate(c) for c in issued_certificates],
        milestones_awarded=[
            MilestoneStudentRead.from_milestone(a.milestone, a) for a in awarded_milestones
        ],
    )


async def _quiz_in_course(db: AsyncSession, quiz_id: UUID, course_id: UUID) -> bool:
    return (
        await db.scalar(
            select(SectionQuiz.id)
            .join(Section, Section.id == SectionQuiz.section_id)
            .where(SectionQuiz.quiz_id == quiz_id, Section.course_id == course_id)
            .limit(1)
        )
    ) is not None


async def _after_item_done(db: AsyncSession, user: User, course_id: UUID) -> tuple[list, list]:
    """After a lesson or lab is marked done, or a quiz passed, in `course_id` (P10-25: all three count): the
    course lands in a subscriber's My Learning, a certificate is issued if the course is now complete, milestone
    counters move, and a Premium member who just finished gets the "add these skills to your CV" push."""
    course = await db.get(Course, course_id)
    if course is not None:
        # A subscriber learning a course gets it in My Learning (Phase 9a).
        await ensure_premium_enrollment(db, user, course)
    issued_certificates = await check_and_issue_for_course(db, user, course_id)
    # Quiz-based achievements are awarded on quiz submission, not here.
    awarded_milestones = (await award_progress_rewards(db, user, achievements=False)).milestones
    course_progress_saved(user.id, course_id)
    return issued_certificates, awarded_milestones


@router.put("/labs/{lab_id}/progress", response_model=LessonProgressRead)
async def set_lab_progress(
    lab_id: UUID,
    payload: LessonProgressUpdate,
    course_id: UUID = Query(description="Which course this lab is being done through"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LessonProgressRead:
    """P10-22: mark a lab done (or not), like a lesson. Same access gate as the lab's content."""
    lab = await db.get(Lab, lab_id)
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    link = await authorize_lab_access(db, lab, course_id, user)
    if link is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This lab isn't part of that course")

    if payload.completed:
        # Two quick clicks may race: the second insert is a no-op instead of a unique-constraint error.
        await db.execute(
            pg_insert(LabProgress)
            .values(id=uuid4(), user_id=user.id, lab_id=lab_id)
            .on_conflict_do_nothing(constraint="uq_lab_progress_user_lab")
        )
    else:
        await db.execute(delete(LabProgress).where(LabProgress.lab_id == lab_id, LabProgress.user_id == user.id))
    await db.commit()

    issued_certificates, awarded_milestones = (
        await _after_item_done(db, user, course_id) if payload.completed else ([], [])
    )
    return LessonProgressRead(
        completed=payload.completed,
        certificates_issued=[CertificateRead.from_certificate(c) for c in issued_certificates],
        milestones_awarded=[MilestoneStudentRead.from_milestone(a.milestone, a) for a in awarded_milestones],
    )


@router.put("/lessons/{lesson_id}/bookmark", response_model=LessonBookmarkRead)
async def set_lesson_bookmark(
    lesson_id: UUID,
    payload: LessonBookmarkUpdate,
    course_id: UUID | None = Query(
        default=None, description="Which course's section this lesson is being viewed through"
    ),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LessonBookmarkRead:
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    # Same access gate as rating/content/progress -- only someone who can
    # legitimately view this lesson can bookmark it.
    await authorize_lesson_access(db, lesson, course_id, user)

    existing = await db.scalar(
        select(LessonBookmark).where(
            LessonBookmark.lesson_id == lesson_id, LessonBookmark.user_id == user.id
        )
    )
    if payload.bookmarked:
        if existing is None:
            db.add(LessonBookmark(user_id=user.id, lesson_id=lesson_id))
    elif existing is not None:
        await db.delete(existing)

    await db.commit()
    return LessonBookmarkRead(bookmarked=payload.bookmarked)


@router.get("/lessons/{lesson_id}/note", response_model=LessonNoteRead)
async def get_lesson_note(
    lesson_id: UUID,
    course_id: UUID | None = Query(
        default=None, description="Which course's section this lesson is being viewed through"
    ),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LessonNoteRead:
    """The signed-in user's private notes for this lesson (empty if none)."""
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    # Same gate as the lesson content: notes only for lessons you can view.
    await authorize_lesson_access(db, lesson, course_id, user)

    note = await db.scalar(
        select(LessonNote).where(LessonNote.lesson_id == lesson_id, LessonNote.user_id == user.id)
    )
    if note is None:
        return LessonNoteRead(body="", updated_at=None)
    return LessonNoteRead(body=note.body, updated_at=note.updated_at)


@router.put("/lessons/{lesson_id}/note", response_model=LessonNoteRead)
async def save_lesson_note(
    lesson_id: UUID,
    payload: LessonNoteUpdate,
    course_id: UUID | None = Query(
        default=None, description="Which course's section this lesson is being viewed through"
    ),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LessonNoteRead:
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    await authorize_lesson_access(db, lesson, course_id, user)

    note = await db.scalar(
        select(LessonNote).where(LessonNote.lesson_id == lesson_id, LessonNote.user_id == user.id)
    )
    now = datetime.now(timezone.utc)
    if note is None:
        note = LessonNote(user_id=user.id, lesson_id=lesson_id, body=payload.body, updated_at=now)
        db.add(note)
    else:
        note.body = payload.body
        note.updated_at = now

    await db.commit()
    return LessonNoteRead(body=payload.body, updated_at=now)


def _build_quiz_public(quiz: Quiz) -> QuizPublicRead:
    return QuizPublicRead(
        id=quiz.id,
        title=quiz.title,
        description=quiz.description,
        questions=[
            QuizQuestionPublicRead(
                id=q.id,
                type=q.type,
                prompt=q.prompt,
                data=strip_answer_key(q.type, q.data),
                order=q.order,
            )
            for q in sorted(quiz.questions, key=lambda q: q.order)
        ],
    )


async def _quiz_preview_open(db: AsyncSession, quiz_id: UUID) -> bool:
    """A preview quiz opens to everyone if a Published course links it, or if no course does (a standalone quiz);
    one only in Coming-soon or draft courses stays closed until published (BLUEPRINT v53, as for lessons and labs)."""
    statuses = (await db.scalars(
        select(Course.status).join(Section, Section.course_id == Course.id)
        .join(SectionQuiz, SectionQuiz.section_id == Section.id).where(SectionQuiz.quiz_id == quiz_id)
    )).all()
    return not statuses or CourseStatus.PUBLISHED in statuses


async def _authorize_quiz_access(
    db: AsyncSession, quiz: Quiz, course_id: UUID | None, user: User | None
) -> None:
    """Raises if the caller can't see this quiz's real content. Shared by the
    content-fetch and submit routes -- submit never trusts that reaching it
    means the student legitimately saw the quiz via get_quiz_content first."""
    if quiz.is_preview and not await courses_hidden(db) and await _quiz_preview_open(db, quiz.id):
        return

    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Login required to view this quiz")

    link = None
    if course_id is not None:
        link = await db.scalar(
            select(SectionQuiz)
            .join(Section, SectionQuiz.section_id == Section.id)
            .where(SectionQuiz.quiz_id == quiz.id, Section.course_id == course_id)
        )
    if link is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="course_id is required")

    course = await db.get(Course, course_id)
    if not await has_course_access(db, user, course):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Enrollment required")


@router.get("/quizzes/{quiz_id}/content", response_model=QuizPublicRead)
async def get_quiz_content(
    quiz_id: UUID,
    course_id: UUID | None = Query(
        default=None, description="Which course's section this quiz is being viewed through"
    ),
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> QuizPublicRead:
    quiz = await db.get(Quiz, quiz_id, options=(selectinload(Quiz.questions),))
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    await _authorize_quiz_access(db, quiz, course_id, user)
    await touch_activity(db, user)
    return _build_quiz_public(quiz)


@router.get("/quizzes/{quiz_id}/attempts", response_model=list[QuizAttemptRead])
async def list_my_quiz_attempts(
    quiz_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[QuizAttemptRead]:
    """The current student's own past attempts at this quiz -- shown on the
    quiz start screen so they can see their history before (re)taking it.
    Scoped to `user.id` so a student never sees anyone else's attempts."""
    attempts = list(
        await db.scalars(
            select(QuizAttempt)
            .where(QuizAttempt.quiz_id == quiz_id, QuizAttempt.user_id == user.id)
            .order_by(QuizAttempt.created_at.desc())
        )
    )
    return [QuizAttemptRead.from_attempt(a) for a in attempts]


@router.post("/quizzes/{quiz_id}/questions/{question_id}/check", response_model=QuizQuestionResult)
async def check_quiz_answer(
    quiz_id: UUID,
    question_id: UUID,
    payload: QuizQuestionCheckRequest,
    course_id: UUID | None = Query(default=None),
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> QuizQuestionResult:
    """Grades a single answer on demand -- backs practice mode's "reveal
    instantly" toggle so a student can see whether they were right (and read
    the explanation) before moving to the next question, without the full
    quiz having to be submitted first. Nothing is persisted here; only the
    final submit_quiz call below creates a QuizAttempt."""
    quiz = await db.get(Quiz, quiz_id, options=(selectinload(Quiz.questions),))
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    await _authorize_quiz_access(db, quiz, course_id, user)

    question = next((q for q in quiz.questions if q.id == question_id), None)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    return QuizQuestionResult(
        question_id=question.id,
        correct=grade_answer(question.type, question.data, payload.answer),
        correct_answer=correct_answer_summary(question.type, question.data),
        explanation=question.explanation,
    )


@router.post("/quizzes/{quiz_id}/submit", response_model=QuizSubmitResult)
async def submit_quiz(
    quiz_id: UUID,
    payload: QuizSubmitRequest,
    course_id: UUID | None = Query(default=None),
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> QuizSubmitResult:
    quiz = await db.get(Quiz, quiz_id, options=(selectinload(Quiz.questions),))
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    await _authorize_quiz_access(db, quiz, course_id, user)

    answers_by_question = {a.question_id: a.answer for a in payload.answers}
    results = []
    answer_log = []
    score = 0
    # Iterate every question in the quiz, not just the ones a client bothered
    # to submit an answer for -- a question the student never answered (e.g.
    # its 60s timer ran out) still needs to show up as an incorrect result on
    # the scorecard rather than silently disappearing.
    for question in sorted(quiz.questions, key=lambda q: q.order):
        answer = answers_by_question.get(question.id)
        is_correct = grade_answer(question.type, question.data, answer)
        if is_correct:
            score += 1
        results.append(
            QuizQuestionResult(
                question_id=question.id,
                correct=is_correct,
                correct_answer=correct_answer_summary(question.type, question.data),
                explanation=question.explanation,
            )
        )
        answer_log.append({"question_id": str(question.id), "answer": answer, "correct": is_correct})

    total = len(quiz.questions)
    passed = total > 0 and (score / total) >= PASS_THRESHOLD

    awarded_achievements = []
    issued_certificates: list = []
    awarded_milestones: list = []
    if user is not None:
        # Only a course the quiz is really part of (a preview quiz is open with any course_id, and an unknown id
        # would break the attempt's foreign key).
        in_course = course_id is not None and await _quiz_in_course(db, quiz.id, course_id)
        db.add(
            QuizAttempt(
                quiz_id=quiz.id,
                user_id=user.id,
                course_id=course_id if in_course else None,
                is_practice=payload.is_practice,
                score=score,
                total=total,
                passed=passed,
                answers=answer_log,
            )
        )
        await db.commit()
        if not payload.is_practice:
            awarded_achievements = (
                await award_progress_rewards(db, user, milestones=False)
            ).achievements
        if passed and not payload.is_practice and in_course:
            # P10-25: a passed quiz is a done course item, like a lesson or lab. Only for a course the quiz is
            # really part of (a preview quiz is open with any course_id).
            issued_certificates, awarded_milestones = await _after_item_done(db, user, course_id)

    return QuizSubmitResult(
        score=score,
        total=total,
        passed=passed,
        results=results,
        achievements_awarded=[
            AchievementStudentRead.from_achievement(a.achievement, a) for a in awarded_achievements
        ],
        certificates_issued=[CertificateRead.from_certificate(c) for c in issued_certificates],
        milestones_awarded=[MilestoneStudentRead.from_milestone(a.milestone, a) for a in awarded_milestones],
    )
