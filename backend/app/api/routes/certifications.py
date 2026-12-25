import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user_optional, require_role
from app.core.slugify import slugify
from app.database import get_db
from app.services.site_features import require_feature
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.course import Course, CourseStatus, Quiz, Section, SectionLesson, SectionQuiz
from app.models.lab import CourseLabAttachment
from app.models.learning_path import LearningPath, LearningPathStatus
from app.models.taxonomy import learning_path_tools
from app.models.user import Role, User
from app.schemas.certification import (
    CertificationCatalogDetail,
    CertificationCatalogItem,
    CertificationCourseCatalogItem,
    CertificationDomainPublic,
    CertificationPathLink,
    CertificationCreate,
    CertificationDetailRead,
    CertificationItemAdd,
    CertificationItemRead,
    CertificationItemUpdate,
    CertificationRead,
    CertificationUpdate,
)
from app.schemas.course import ReorderItem
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead
from app.services.catalog_course_items import path_course_item
from app.services.course_progress import ItemCounts, completed_counts
from app.services.taxonomy import create_mixed_tools, get_or_create_tags, update_mixed_tools
from app.services.enrollment_stats import certification_learner_counts

router = APIRouter(prefix="/api", tags=["certifications"])

DETAIL_OPTIONS = (
    selectinload(Certification.items).selectinload(CertificationCourse.course).selectinload(Course.instructor),
    selectinload(Certification.items).selectinload(CertificationCourse.course).selectinload(Course.category),
    selectinload(Certification.items).selectinload(CertificationCourse.course).selectinload(Course.tags),
    selectinload(Certification.items).selectinload(CertificationCourse.course).selectinload(Course.tools),
    selectinload(Certification.items)
    .selectinload(CertificationCourse.course)
    .selectinload(Course.sections)
    .selectinload(Section.lesson_links)
    .selectinload(SectionLesson.lesson),
    selectinload(Certification.items)
    .selectinload(CertificationCourse.course)
    .selectinload(Course.sections)
    .selectinload(Section.quiz_links)
    .selectinload(SectionQuiz.quiz)
    .selectinload(Quiz.questions),
    selectinload(Certification.items)
    .selectinload(CertificationCourse.course)
    .selectinload(Course.lab_attachments)
    .selectinload(CourseLabAttachment.lab),
    selectinload(Certification.category),
    selectinload(Certification.tags),
    selectinload(Certification.tools),
)


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "certification"
    slug = base
    while await db.scalar(select(Certification).where(Certification.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_or_404(db: AsyncSession, certification_id: UUID) -> Certification:
    certification = await db.get(Certification, certification_id, options=DETAIL_OPTIONS)
    if certification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification not found")
    return certification


# --- Admin curation ---


@router.post(
    "/admin/certifications", response_model=CertificationRead, status_code=status.HTTP_201_CREATED
)
async def create_certification(
    payload: CertificationCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Certification:
    slug = payload.slug or await _unique_slug(db, payload.title)
    tags = await get_or_create_tags(db, payload.tag_names)
    tools = await create_mixed_tools(db, payload.tool_names, payload.cert_names)
    certification = Certification(
        title=payload.title,
        slug=slug,
        description=payload.description,
        thumbnail_url=payload.thumbnail_url,
        category_id=payload.category_id,
        tags=tags,
        tools=tools,
        job_roles=[r.model_dump() for r in payload.job_roles or []],
        job_keywords=payload.job_keywords or [],
    )
    db.add(certification)
    await db.commit()
    await db.refresh(certification, attribute_names=["category", "tags", "tools"])
    return certification


@router.get("/admin/certifications", response_model=list[CertificationRead])
async def list_certifications_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Certification]:
    query = (
        select(Certification)
        .order_by(Certification.created_at.desc())
        .options(
            selectinload(Certification.category),
            selectinload(Certification.tags),
            selectinload(Certification.tools),
        )
    )
    return list(await db.scalars(query))


@router.get("/admin/certifications/{certification_id}", response_model=CertificationDetailRead)
async def get_certification_admin(
    certification_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Certification:
    return await _get_or_404(db, certification_id)


@router.patch("/admin/certifications/{certification_id}", response_model=CertificationRead)
async def update_certification(
    certification_id: UUID,
    payload: CertificationUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Certification:
    certification = await _get_or_404(db, certification_id)
    updates = payload.model_dump(exclude_unset=True)
    tag_names = updates.pop("tag_names", None)
    tool_names = updates.pop("tool_names", None)
    cert_names = updates.pop("cert_names", None)
    for field in ("exam_domains", "readiness_items", "faqs", "no_coding", "job_roles", "job_keywords"):
        if field in updates and updates[field] is None:
            updates.pop(field)  # non-nullable columns: null means "leave as is"
    if "exam_domains" in updates:
        updates["exam_domains"] = [
            {**d, "course_id": str(d["course_id"]) if d.get("course_id") else None} for d in updates["exam_domains"]
        ]
    for field, value in updates.items():
        setattr(certification, field, value)
    if tag_names is not None:
        certification.tags = await get_or_create_tags(db, tag_names)
    merged_tools = await update_mixed_tools(db, certification.tools, tool_names, cert_names)
    if merged_tools is not None:
        certification.tools = merged_tools
    await db.commit()
    await db.refresh(certification, attribute_names=["category", "tags", "tools"])
    return certification


@router.delete("/admin/certifications/{certification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_certification(
    certification_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    certification = await _get_or_404(db, certification_id)
    await db.delete(certification)
    await db.commit()


@router.post(
    "/admin/certifications/{certification_id}/items",
    response_model=CertificationItemRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_certification_item(
    certification_id: UUID,
    payload: CertificationItemAdd,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> CertificationCourse:
    certification = await _get_or_404(db, certification_id)
    course = await db.get(Course, payload.course_id)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    item = CertificationCourse(
        certification_id=certification.id,
        course_id=course.id,
        order=payload.order,
        stage=(payload.stage or "").strip() or None,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item, attribute_names=["course"])
    await db.refresh(item.course, attribute_names=["category", "tags", "tools"])
    return item


@router.delete(
    "/admin/certifications/{certification_id}/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_certification_item(
    certification_id: UUID,
    item_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    item = await db.get(CertificationCourse, item_id)
    if item is None or item.certification_id != certification_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    await db.delete(item)
    await db.commit()


@router.patch(
    "/admin/certifications/{certification_id}/items/reorder",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def reorder_certification_items(
    certification_id: UUID,
    items: list[ReorderItem],
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    for item in items:
        row = await db.get(CertificationCourse, item.id)
        if row is not None and row.certification_id == certification_id:
            row.order = item.order
    await db.commit()


@router.patch(
    "/admin/certifications/{certification_id}/items/{item_id}",
    response_model=CertificationItemRead,
)
async def update_certification_item(
    certification_id: UUID,
    item_id: UUID,
    payload: CertificationItemUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> CertificationCourse:
    """Sets the prep-plan stage label ("Foundations", "Exam prep") shown on
    the public page as "Step N · <stage>" (blank clears it)."""
    item = await db.get(CertificationCourse, item_id)
    if item is None or item.certification_id != certification_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    if "stage" in payload.model_fields_set:
        item.stage = (payload.stage or "").strip() or None
    await db.commit()
    await db.refresh(item, attribute_names=["course"])
    await db.refresh(item.course, attribute_names=["category", "tags", "tools"])
    return item


# --- Public catalog ---


@router.get("/catalog/certifications", response_model=list[CertificationCatalogItem], dependencies=[Depends(require_feature("courses"))])
async def list_certifications_catalog(db: AsyncSession = Depends(get_db)) -> list[CertificationCatalogItem]:
    # Counts only courses a visitor can take now (not drafts or coming-soon).
    course_count = func.count(Course.id).label("course_count")
    query = (
        select(Certification, course_count)
        .outerjoin(CertificationCourse, CertificationCourse.certification_id == Certification.id)
        .outerjoin(
            Course, (Course.id == CertificationCourse.course_id) & (Course.status == CourseStatus.PUBLISHED)
        )
        .where(Certification.status == CertificationStatus.PUBLISHED)
        .group_by(Certification.id)
        .order_by(Certification.created_at.desc())
        .options(selectinload(Certification.category), selectinload(Certification.tools))
    )
    rows = (await db.execute(query)).all()
    learners = await certification_learner_counts(db, [certification.id for certification, _ in rows])
    return [
        CertificationCatalogItem(
            id=certification.id,
            title=certification.title,
            slug=certification.slug,
            description=certification.description,
            thumbnail_url=certification.thumbnail_url,
            course_count=count,
            learner_count=learners.get(certification.id, 0),
            category=CategoryRead.model_validate(certification.category) if certification.category else None,
            tools=[ToolRead.model_validate(t) for t in certification.tool_items],
            certs=[ToolRead.model_validate(t) for t in certification.cert_items],
        )
        for certification, count in rows
    ]


@router.get("/catalog/certifications/{slug}", response_model=CertificationCatalogDetail, dependencies=[Depends(require_feature("courses"))])
async def get_certification_catalog(
    slug: str,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> CertificationCatalogDetail:
    certification = await db.scalar(
        select(Certification)
        .where(Certification.slug == slug, Certification.status == CertificationStatus.PUBLISHED)
        .options(*DETAIL_OPTIONS)
    )
    if certification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certification not found")

    published_items = [
        item
        for item in sorted(certification.items, key=lambda i: i.order)
        if item.course.status in (CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)
    ]
    done_by_course = (
        await completed_counts(db, user.id, [item.course.id for item in published_items])
        if user is not None
        else {}
    )
    courses: list[CertificationCourseCatalogItem] = []
    for item in published_items:
        base = path_course_item(item, done_by_course.get(item.course.id, ItemCounts()) if user is not None else None)
        question_count = 0
        if not base.coming_soon:
            quizzes = {link.quiz.id: link.quiz for section in item.course.sections for link in section.quiz_links}
            question_count = sum(len(quiz.questions) for quiz in quizzes.values())
        courses.append(CertificationCourseCatalogItem(**base.model_dump(), question_count=question_count))

    by_id = {str(c.id): c for c in courses}
    domains = []
    for domain in certification.exam_domains or []:
        course = by_id.get(str(domain.get("course_id"))) if domain.get("course_id") else None
        domains.append(
            CertificationDomainPublic(
                name=domain.get("name", ""),
                weight_percent=domain.get("weight_percent"),
                course_title=course.title if course else None,
                course_slug=course.slug if course else None,
            )
        )

    # Learning paths linking the same certification (shared CERT tool), the
    # reverse of the path page's "Prepares you for" list.
    cert_ids = [t.id for t in certification.cert_items]
    paths: list[LearningPath] = []
    if cert_ids:
        paths = list(
            await db.scalars(
                select(LearningPath)
                .where(
                    LearningPath.status == LearningPathStatus.PUBLISHED,
                    LearningPath.id.in_(
                        select(learning_path_tools.c.learning_path_id).where(
                            learning_path_tools.c.tool_id.in_(cert_ids)
                        )
                    ),
                )
                .order_by(LearningPath.title)
                .options(selectinload(LearningPath.tools))
            )
        )

    learner_count = (await certification_learner_counts(db, [certification.id])).get(certification.id, 0)
    return CertificationCatalogDetail(
        learner_count=learner_count,
        id=certification.id,
        title=certification.title,
        slug=certification.slug,
        description=certification.description,
        thumbnail_url=certification.thumbnail_url,
        category=CategoryRead.model_validate(certification.category) if certification.category else None,
        tags=[TagRead.model_validate(tag) for tag in certification.tags],
        tools=[ToolRead.model_validate(t) for t in certification.tool_items],
        certs=[ToolRead.model_validate(t) for t in certification.cert_items],
        courses=courses,
        exam_duration=certification.exam_duration,
        exam_questions=certification.exam_questions,
        exam_fee=certification.exam_fee,
        exam_delivery=certification.exam_delivery,
        official_url=certification.official_url,
        facts_checked_on=certification.facts_checked_on,
        practice_target_percent=certification.practice_target_percent,
        no_coding=certification.no_coding,
        exam_domains=domains,
        readiness_items=certification.readiness_items or [],
        readiness_threshold=certification.readiness_threshold,
        faqs=certification.faqs or [],
        learning_paths=[
            CertificationPathLink(
                id=p.id,
                title=p.title,
                slug=p.slug,
                kind=p.kind,
                certs=[ToolRead.model_validate(t) for t in p.cert_items],
            )
            for p in paths
        ],
    )
