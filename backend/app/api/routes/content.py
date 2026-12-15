import asyncio
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import ensure_content_owner_or_admin, require_role
from app.database import get_db
from app.models.course import (
    Lesson,
    LessonResource,
    Quiz,
    QuizQuestion,
    QuizResource,
    SectionLesson,
    SectionQuiz,
    VideoProvider,
)
from app.models.lab import CourseLabAttachment, Lab, LabResource, LabVideoProvider
from app.models.community import CommunityPost
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_progress import LessonProgress
from app.models.lesson_rating import LessonRating
from app.models.quiz_attempt import QuizAttempt
from app.models.reference_document import CourseReferenceDocAttachment, ReferenceDocument
from app.models.user import Role, User
from app.schemas.course import LessonCreate, LessonRead, LessonUpdate, ReorderItem
from app.schemas.lab import LabCreate, LabRead, LabUpdate
from app.schemas.lab_resource import LabResourceCreate, LabResourceRead, LabResourceUpdate
from app.schemas.lesson_resource import (
    LessonResourceCreate,
    LessonResourceRead,
    LessonResourceUpdate,
)
from app.schemas.quiz import (
    QuizCreate,
    QuizDetailRead,
    QuizQuestionCreate,
    QuizQuestionRead,
    QuizQuestionUpdate,
    QuizRead,
    QuizUpdate,
)
from app.schemas.quiz_resource import QuizResourceCreate, QuizResourceRead, QuizResourceUpdate
from app.schemas.reference_document import (
    ReferenceDocumentCreate,
    ReferenceDocumentRead,
    ReferenceDocumentUpdate,
)
from app.services import storage
from app.services import video_pipeline as vp
from app.services.quiz import validate_question_data
from app.services.youtube import fetch_duration_seconds

router = APIRouter(prefix="/api/content", tags=["content"])


def _lesson_read_with_count(lesson: Lesson, count: int) -> dict:
    data = LessonRead.model_validate(lesson).model_dump()
    data["attachment_count"] = count
    return data


def _lab_read_with_count(lab: Lab, count: int) -> dict:
    data = LabRead.model_validate(lab).model_dump()
    data["attachment_count"] = count
    return data


def _doc_read_with_count(doc: ReferenceDocument, count: int) -> dict:
    data = ReferenceDocumentRead.model_validate(doc).model_dump()
    data["attachment_count"] = count
    return data


async def _autofill_lesson_duration(lesson: Lesson) -> None:
    """When a lesson points at a YouTube video, look up its real length and
    use that over whatever duration_seconds was passed in -- manual entry only
    matters for TEXT lessons, or as a fallback if the lookup fails (no API key
    configured, video not found, network error)."""
    if lesson.video_provider != VideoProvider.YOUTUBE or not lesson.video_url:
        return
    duration = await asyncio.to_thread(fetch_duration_seconds, lesson.video_url)
    if duration is not None:
        lesson.duration_seconds = duration


async def _autofill_lab_duration(lab: Lab) -> None:
    """Same as _autofill_lesson_duration -- a lab's own duration_seconds is
    only a manual fallback once it has a YouTube video walkthrough."""
    if lab.video_provider != LabVideoProvider.YOUTUBE or not lab.video_url:
        return
    duration = await asyncio.to_thread(fetch_duration_seconds, lab.video_url)
    if duration is not None:
        lab.duration_seconds = duration


def _keep_unchanged_video(current_duration: int | None, updates: dict) -> None:
    """The edit forms post the video URL back with provider YOUTUBE and the
    duration in whole minutes: drop those for an unchanged URL of our own Blob
    video, keeping provider S3 (signed links for learners) and the exact duration."""
    updates.pop("video_url", None)
    updates.pop("video_provider", None)
    dur = updates.get("duration_seconds")
    if dur is None or (current_duration and dur == round(current_duration / 60) * 60):
        updates.pop("duration_seconds", None)


def _keep_own_lesson_video(lesson: Lesson, updates: dict) -> None:
    """Lesson twin of _keep_pipeline_video: a course studio render or video
    pipeline upload (provider S3) survives a form save with the URL unchanged."""
    if lesson.video_provider != VideoProvider.S3 or not lesson.video_url:
        return
    if "video_url" not in updates or (updates.get("video_url") or "").strip() != lesson.video_url:
        return
    _keep_unchanged_video(lesson.duration_seconds, updates)


def _keep_pipeline_video(lab: Lab, updates: dict) -> None:
    """P9-30: the lab form posts its video URL back with provider YOUTUBE and
    the duration in whole minutes. When the lab plays a video pipeline upload
    and the URL comes back unchanged, keep the video as it is (provider S3, so
    learners keep getting signed links) and its exact duration."""
    if lab.video_provider != LabVideoProvider.S3 or not storage.pipeline_lab_video_blob(lab.video_url, lab.id):
        return
    if "video_url" not in updates or (updates.get("video_url") or "").strip() != lab.video_url:
        return
    _keep_unchanged_video(lab.duration_seconds, updates)


# --- Lessons ---


@router.post("/lessons", response_model=LessonRead, status_code=status.HTTP_201_CREATED)
async def create_content_lesson(
    payload: LessonCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lesson:
    data = payload.model_dump(exclude={"order"})
    lesson = Lesson(instructor_id=user.id, **data)
    await _autofill_lesson_duration(lesson)
    db.add(lesson)
    await db.commit()
    await db.refresh(lesson)
    return lesson


@router.get("/lessons")
async def list_content_lessons(
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    query = select(Lesson).order_by(Lesson.created_at.desc())
    if user.role == Role.INSTRUCTOR:
        query = query.where(Lesson.instructor_id == user.id)
    lessons = list(await db.scalars(query))

    counts = dict(
        (row.lesson_id, row.count)
        for row in (
            await db.execute(
                select(SectionLesson.lesson_id, func.count(SectionLesson.id).label("count")).group_by(
                    SectionLesson.lesson_id
                )
            )
        ).all()
    )
    return [_lesson_read_with_count(lesson, counts.get(lesson.id, 0)) for lesson in lessons]


@router.get("/lessons/{lesson_id}")
async def get_content_lesson(
    lesson_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    lesson = await db.get(Lesson, lesson_id, options=(selectinload(Lesson.resources),))
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    ensure_content_owner_or_admin(user, lesson.instructor_id)
    count = await db.scalar(
        select(func.count(SectionLesson.id)).where(SectionLesson.lesson_id == lesson_id)
    )
    data = _lesson_read_with_count(lesson, count or 0)
    data["resources"] = [
        LessonResourceRead.model_validate(r).model_dump()
        for r in sorted(lesson.resources, key=lambda r: r.order)
    ]
    return data


@router.patch("/lessons/{lesson_id}", response_model=LessonRead)
async def update_content_lesson(
    lesson_id: UUID,
    payload: LessonUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lesson:
    # Locked like the video pipeline's attach, so a save can't race it.
    lesson = await db.scalar(
        select(Lesson).where(Lesson.id == lesson_id).with_for_update().execution_options(populate_existing=True)
    )
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    ensure_content_owner_or_admin(user, lesson.instructor_id)
    updates = payload.model_dump(exclude_unset=True)
    _keep_own_lesson_video(lesson, updates)
    for field, value in updates.items():
        setattr(lesson, field, value)
    if "video_url" in updates:
        await _autofill_lesson_duration(lesson)
    await db.commit()
    await db.refresh(lesson)
    return lesson


@router.delete("/lessons/{lesson_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_content_lesson(
    lesson_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    lesson = await db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    ensure_content_owner_or_admin(user, lesson.instructor_id)
    count = await db.scalar(
        select(func.count(SectionLesson.id)).where(SectionLesson.lesson_id == lesson_id)
    )
    if count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This lesson is attached to {count} section(s). Detach it first.",
        )
    # Students' progress, bookmarks and ratings on a removed lesson have
    # nothing left to point at; discussion posts stay, just unlinked. Without
    # this the delete crashed on the foreign keys.
    await db.execute(delete(LessonProgress).where(LessonProgress.lesson_id == lesson_id))
    await db.execute(delete(LessonBookmark).where(LessonBookmark.lesson_id == lesson_id))
    await db.execute(delete(LessonRating).where(LessonRating.lesson_id == lesson_id))
    await db.execute(update(CommunityPost).where(CommunityPost.lesson_id == lesson_id).values(lesson_id=None))
    await db.delete(lesson)
    await db.commit()


async def _get_owned_lesson(db: AsyncSession, lesson_id: UUID, user: User) -> Lesson:
    lesson = await db.get(Lesson, lesson_id, options=(selectinload(Lesson.resources),))
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    ensure_content_owner_or_admin(user, lesson.instructor_id)
    return lesson


@router.post(
    "/lessons/{lesson_id}/resources",
    response_model=LessonResourceRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_lesson_resource(
    lesson_id: UUID,
    payload: LessonResourceCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> LessonResource:
    await _get_owned_lesson(db, lesson_id, user)
    resource = LessonResource(lesson_id=lesson_id, **payload.model_dump())
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.patch("/lessons/{lesson_id}/resources/{resource_id}", response_model=LessonResourceRead)
async def update_lesson_resource(
    lesson_id: UUID,
    resource_id: UUID,
    payload: LessonResourceUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> LessonResource:
    lesson = await _get_owned_lesson(db, lesson_id, user)
    resource = next((r for r in lesson.resources if r.id == resource_id), None)
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(resource, field, value)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.delete(
    "/lessons/{lesson_id}/resources/{resource_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_lesson_resource(
    lesson_id: UUID,
    resource_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    lesson = await _get_owned_lesson(db, lesson_id, user)
    resource = next((r for r in lesson.resources if r.id == resource_id), None)
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    await db.delete(resource)
    await db.commit()


# --- Labs ---


@router.post("/labs", response_model=LabRead, status_code=status.HTTP_201_CREATED)
async def create_content_lab(
    payload: LabCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lab:
    data = payload.model_dump(exclude={"order", "section_id"})
    lab = Lab(instructor_id=user.id, **data)
    await _autofill_lab_duration(lab)
    db.add(lab)
    await db.commit()
    await db.refresh(lab)
    return lab


@router.get("/labs")
async def list_content_labs(
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    query = select(Lab).order_by(Lab.id.desc())
    if user.role == Role.INSTRUCTOR:
        query = query.where(Lab.instructor_id == user.id)
    labs = list(await db.scalars(query))

    counts = dict(
        (row.lab_id, row.count)
        for row in (
            await db.execute(
                select(
                    CourseLabAttachment.lab_id, func.count(CourseLabAttachment.id).label("count")
                ).group_by(CourseLabAttachment.lab_id)
            )
        ).all()
    )
    return [_lab_read_with_count(lab, counts.get(lab.id, 0)) for lab in labs]


@router.get("/labs/{lab_id}")
async def get_content_lab(
    lab_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    lab = await db.get(Lab, lab_id, options=(selectinload(Lab.resources),))
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    ensure_content_owner_or_admin(user, lab.instructor_id)
    count = await db.scalar(
        select(func.count(CourseLabAttachment.id)).where(CourseLabAttachment.lab_id == lab_id)
    )
    data = _lab_read_with_count(lab, count or 0)
    data["resources"] = [
        LabResourceRead.model_validate(r).model_dump() for r in sorted(lab.resources, key=lambda r: r.order)
    ]
    return data


@router.patch("/labs/{lab_id}", response_model=LabRead)
async def update_content_lab(
    lab_id: UUID,
    payload: LabUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Lab:
    # Locked like the video pipeline's attach, so a save can't race it.
    lab = await db.scalar(
        select(Lab).where(Lab.id == lab_id).with_for_update().execution_options(populate_existing=True)
    )
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    ensure_content_owner_or_admin(user, lab.instructor_id)
    updates = payload.model_dump(exclude_unset=True)
    _keep_pipeline_video(lab, updates)
    stale: list[str] = []
    if "video_url" in updates and (updates["video_url"] or None) != lab.video_url:
        # The English video goes or changes: its pipeline files and any
        # other-language tracks (recorded for the old one) go with it (P9-30).
        old_blob = storage.pipeline_lab_video_blob(lab.video_url, lab.id)
        if old_blob:
            stale += storage.companion_blobs(old_blob)
        stale += await vp.drop_lab_tracks(db, lab)
    for field, value in updates.items():
        setattr(lab, field, value)
    if "video_url" in updates:
        await _autofill_lab_duration(lab)
    await db.commit()
    if stale:
        await vp.delete_unused_blobs(db, stale)
    await db.refresh(lab)
    return lab


@router.delete("/labs/{lab_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_content_lab(
    lab_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    lab = await db.get(Lab, lab_id)
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    ensure_content_owner_or_admin(user, lab.instructor_id)
    count = await db.scalar(
        select(func.count(CourseLabAttachment.id)).where(CourseLabAttachment.lab_id == lab_id)
    )
    if count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This lab is attached to {count} course(s). Detach it first.",
        )
    await db.delete(lab)
    await db.commit()


async def _get_owned_lab(db: AsyncSession, lab_id: UUID, user: User) -> Lab:
    lab = await db.get(Lab, lab_id, options=(selectinload(Lab.resources),))
    if lab is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    ensure_content_owner_or_admin(user, lab.instructor_id)
    return lab


@router.post(
    "/labs/{lab_id}/resources",
    response_model=LabResourceRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_lab_resource(
    lab_id: UUID,
    payload: LabResourceCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> LabResource:
    await _get_owned_lab(db, lab_id, user)
    resource = LabResource(lab_id=lab_id, **payload.model_dump())
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.patch("/labs/{lab_id}/resources/{resource_id}", response_model=LabResourceRead)
async def update_lab_resource(
    lab_id: UUID,
    resource_id: UUID,
    payload: LabResourceUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> LabResource:
    lab = await _get_owned_lab(db, lab_id, user)
    resource = next((r for r in lab.resources if r.id == resource_id), None)
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(resource, field, value)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.delete(
    "/labs/{lab_id}/resources/{resource_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_lab_resource(
    lab_id: UUID,
    resource_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    lab = await _get_owned_lab(db, lab_id, user)
    resource = next((r for r in lab.resources if r.id == resource_id), None)
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    await db.delete(resource)
    await db.commit()


# --- Reference documents ---


@router.post(
    "/reference-docs", response_model=ReferenceDocumentRead, status_code=status.HTTP_201_CREATED
)
async def create_content_reference_doc(
    payload: ReferenceDocumentCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> ReferenceDocument:
    data = payload.model_dump(exclude={"order", "section_id"})
    doc = ReferenceDocument(instructor_id=user.id, **data)
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return doc


@router.get("/reference-docs")
async def list_content_reference_docs(
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    query = select(ReferenceDocument).order_by(ReferenceDocument.id.desc())
    if user.role == Role.INSTRUCTOR:
        query = query.where(ReferenceDocument.instructor_id == user.id)
    docs = list(await db.scalars(query))

    counts = dict(
        (row.reference_document_id, row.count)
        for row in (
            await db.execute(
                select(
                    CourseReferenceDocAttachment.reference_document_id,
                    func.count(CourseReferenceDocAttachment.id).label("count"),
                ).group_by(CourseReferenceDocAttachment.reference_document_id)
            )
        ).all()
    )
    return [_doc_read_with_count(doc, counts.get(doc.id, 0)) for doc in docs]


@router.get("/reference-docs/{doc_id}")
async def get_content_reference_doc(
    doc_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> dict:
    doc = await db.get(ReferenceDocument, doc_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference document not found")
    ensure_content_owner_or_admin(user, doc.instructor_id)
    count = await db.scalar(
        select(func.count(CourseReferenceDocAttachment.id)).where(
            CourseReferenceDocAttachment.reference_document_id == doc_id
        )
    )
    return _doc_read_with_count(doc, count or 0)


@router.patch("/reference-docs/{doc_id}", response_model=ReferenceDocumentRead)
async def update_content_reference_doc(
    doc_id: UUID,
    payload: ReferenceDocumentUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> ReferenceDocument:
    doc = await db.get(ReferenceDocument, doc_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference document not found")
    ensure_content_owner_or_admin(user, doc.instructor_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(doc, field, value)
    await db.commit()
    await db.refresh(doc)
    return doc


@router.delete("/reference-docs/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_content_reference_doc(
    doc_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    doc = await db.get(ReferenceDocument, doc_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference document not found")
    ensure_content_owner_or_admin(user, doc.instructor_id)
    count = await db.scalar(
        select(func.count(CourseReferenceDocAttachment.id)).where(
            CourseReferenceDocAttachment.reference_document_id == doc_id
        )
    )
    if count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This document is attached to {count} course(s). Detach it first.",
        )
    await db.delete(doc)
    await db.commit()


# --- Quizzes ---

QUIZ_OPTIONS = (selectinload(Quiz.questions), selectinload(Quiz.resources))


def _quiz_read_with_count(quiz: Quiz, count: int) -> dict:
    data = QuizRead.model_validate(quiz).model_dump()
    data["attachment_count"] = count
    return data


async def _get_owned_quiz(db: AsyncSession, quiz_id: UUID, user: User) -> Quiz:
    quiz = await db.get(Quiz, quiz_id, options=QUIZ_OPTIONS)
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    ensure_content_owner_or_admin(user, quiz.instructor_id)
    return quiz


@router.post("/quizzes", response_model=QuizRead, status_code=status.HTTP_201_CREATED)
async def create_content_quiz(
    payload: QuizCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Quiz:
    data = payload.model_dump(exclude={"order"})
    quiz = Quiz(instructor_id=user.id, **data)
    db.add(quiz)
    await db.commit()
    await db.refresh(quiz)
    return quiz


@router.get("/quizzes")
async def list_content_quizzes(
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    query = select(Quiz).order_by(Quiz.created_at.desc())
    if user.role == Role.INSTRUCTOR:
        query = query.where(Quiz.instructor_id == user.id)
    quizzes = list(await db.scalars(query))

    counts = dict(
        (row.quiz_id, row.count)
        for row in (
            await db.execute(
                select(SectionQuiz.quiz_id, func.count(SectionQuiz.id).label("count")).group_by(
                    SectionQuiz.quiz_id
                )
            )
        ).all()
    )
    return [_quiz_read_with_count(quiz, counts.get(quiz.id, 0)) for quiz in quizzes]


@router.get("/quizzes/{quiz_id}", response_model=QuizDetailRead)
async def get_content_quiz(
    quiz_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> QuizDetailRead:
    quiz = await _get_owned_quiz(db, quiz_id, user)
    return QuizDetailRead.from_quiz(quiz)


@router.patch("/quizzes/{quiz_id}", response_model=QuizRead)
async def update_content_quiz(
    quiz_id: UUID,
    payload: QuizUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> Quiz:
    quiz = await _get_owned_quiz(db, quiz_id, user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(quiz, field, value)
    await db.commit()
    await db.refresh(quiz)
    return quiz


@router.delete("/quizzes/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_content_quiz(
    quiz_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    quiz = await db.get(Quiz, quiz_id)
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    ensure_content_owner_or_admin(user, quiz.instructor_id)
    count = await db.scalar(select(func.count(SectionQuiz.id)).where(SectionQuiz.quiz_id == quiz_id))
    if count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This quiz is attached to {count} section(s). Detach it first.",
        )
    # QuizAttempt rows reference this quiz but aren't an ORM-cascaded child
    # relationship (attempts are reporting history, not quiz content) -- clear
    # them explicitly so the FK doesn't turn this into an unhandled 500.
    await db.execute(delete(QuizAttempt).where(QuizAttempt.quiz_id == quiz_id))
    await db.delete(quiz)
    await db.commit()


@router.post(
    "/quizzes/{quiz_id}/questions",
    response_model=QuizQuestionRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_quiz_question(
    quiz_id: UUID,
    payload: QuizQuestionCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> QuizQuestion:
    await _get_owned_quiz(db, quiz_id, user)
    cleaned_data = validate_question_data(payload.type, payload.data)
    question = QuizQuestion(
        quiz_id=quiz_id,
        type=payload.type,
        prompt=payload.prompt,
        data=cleaned_data,
        order=payload.order,
        explanation=payload.explanation,
    )
    db.add(question)
    await db.commit()
    await db.refresh(question)
    return question


@router.patch("/quizzes/{quiz_id}/questions/{question_id}", response_model=QuizQuestionRead)
async def update_quiz_question(
    quiz_id: UUID,
    question_id: UUID,
    payload: QuizQuestionUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> QuizQuestion:
    quiz = await _get_owned_quiz(db, quiz_id, user)
    question = next((q for q in quiz.questions if q.id == question_id), None)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    updates = payload.model_dump(exclude_unset=True)
    new_type = updates.get("type", question.type)
    if "data" in updates:
        updates["data"] = validate_question_data(new_type, updates["data"])
    elif "type" in updates:
        # type changed but data didn't -- re-validate the existing data against
        # the new type so we never store a mismatched shape.
        updates["data"] = validate_question_data(new_type, question.data)
    for field, value in updates.items():
        setattr(question, field, value)
    await db.commit()
    await db.refresh(question)
    return question


@router.delete(
    "/quizzes/{quiz_id}/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_quiz_question(
    quiz_id: UUID,
    question_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    quiz = await _get_owned_quiz(db, quiz_id, user)
    question = next((q for q in quiz.questions if q.id == question_id), None)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    await db.delete(question)
    await db.commit()


@router.patch("/quizzes/{quiz_id}/questions/reorder", status_code=status.HTTP_204_NO_CONTENT)
async def reorder_quiz_questions(
    quiz_id: UUID,
    items: list[ReorderItem],
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    quiz = await _get_owned_quiz(db, quiz_id, user)
    by_id = {q.id: q for q in quiz.questions}
    for item in items:
        question = by_id.get(item.id)
        if question is not None:
            question.order = item.order
    await db.commit()


@router.post(
    "/quizzes/{quiz_id}/resources",
    response_model=QuizResourceRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_quiz_resource(
    quiz_id: UUID,
    payload: QuizResourceCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> QuizResource:
    await _get_owned_quiz(db, quiz_id, user)
    resource = QuizResource(quiz_id=quiz_id, **payload.model_dump())
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.patch("/quizzes/{quiz_id}/resources/{resource_id}", response_model=QuizResourceRead)
async def update_quiz_resource(
    quiz_id: UUID,
    resource_id: UUID,
    payload: QuizResourceUpdate,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> QuizResource:
    quiz = await _get_owned_quiz(db, quiz_id, user)
    resource = next((r for r in quiz.resources if r.id == resource_id), None)
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(resource, field, value)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.delete(
    "/quizzes/{quiz_id}/resources/{resource_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_quiz_resource(
    quiz_id: UUID,
    resource_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.INSTRUCTOR)),
    db: AsyncSession = Depends(get_db),
) -> None:
    quiz = await _get_owned_quiz(db, quiz_id, user)
    resource = next((r for r in quiz.resources if r.id == resource_id), None)
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    await db.delete(resource)
    await db.commit()
