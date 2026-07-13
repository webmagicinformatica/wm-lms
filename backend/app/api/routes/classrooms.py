import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.core.slugify import slugify
from app.database import get_db
from app.models.cart_item import CartItem
from app.models.certificate import Certificate
from app.models.course import Course, CourseStatus, Section, SectionLesson, SectionQuiz
from app.models.event import Event
from app.models.lab import CourseLabAttachment
from app.models.order import Order
from app.models.classroom import (
    Classroom,
    ClassroomBatch,
    ClassroomCourse,
    ClassroomStatus,
    ClassroomTestimonial,
)
from app.models.lead_form import LeadForm
from app.models.taxonomy import Tool, ToolKind
from app.models.user import Role, User
from app.schemas.course import CourseCatalogItem, ReorderItem
from app.schemas.classroom import (
    ClassroomBatchCreate,
    ClassroomBatchRead,
    ClassroomBatchUpdate,
    ClassroomCatalogDetail,
    ClassroomCatalogItem,
    ClassroomCreate,
    ClassroomDetailRead,
    ClassroomItemAdd,
    ClassroomItemRead,
    ClassroomRead,
    ClassroomTestimonialCreate,
    ClassroomTestimonialRead,
    ClassroomTestimonialUpdate,
    ClassroomUpdate,
)
from app.schemas.lead_form import LeadFormFieldRead, LeadFormPublicRead
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead
from app.services.taxonomy import create_mixed_tools, get_or_create_tags, update_mixed_tools

router = APIRouter(prefix="/api", tags=["classrooms"])

DETAIL_OPTIONS = (
    selectinload(Classroom.items).selectinload(ClassroomCourse.course).selectinload(Course.instructor),
    selectinload(Classroom.items).selectinload(ClassroomCourse.course).selectinload(Course.category),
    selectinload(Classroom.items).selectinload(ClassroomCourse.course).selectinload(Course.tags),
    selectinload(Classroom.items).selectinload(ClassroomCourse.course).selectinload(Course.tools),
    selectinload(Classroom.items)
    .selectinload(ClassroomCourse.course)
    .selectinload(Course.sections)
    .selectinload(Section.lesson_links)
    .selectinload(SectionLesson.lesson),
    selectinload(Classroom.items)
    .selectinload(ClassroomCourse.course)
    .selectinload(Course.sections)
    .selectinload(Section.quiz_links)
    .selectinload(SectionQuiz.quiz),
    selectinload(Classroom.items)
    .selectinload(ClassroomCourse.course)
    .selectinload(Course.lab_attachments)
    .selectinload(CourseLabAttachment.lab),
    selectinload(Classroom.batches),
    selectinload(Classroom.category),
    selectinload(Classroom.tags),
    selectinload(Classroom.tools),
    selectinload(Classroom.testimonials),
    selectinload(Classroom.lead_form).selectinload(LeadForm.fields),
)


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "classroom"
    slug = base
    while await db.scalar(select(Classroom).where(Classroom.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_or_404(db: AsyncSession, classroom_id: UUID) -> Classroom:
    classroom = await db.get(Classroom, classroom_id, options=DETAIL_OPTIONS)
    if classroom is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")
    return classroom


# --- Admin curation ---


@router.post("/admin/classrooms", response_model=ClassroomRead, status_code=status.HTTP_201_CREATED)
async def create_classroom(
    payload: ClassroomCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Classroom:
    slug = payload.slug or await _unique_slug(db, payload.title)
    tags = await get_or_create_tags(db, payload.tag_names)
    tools = await create_mixed_tools(db, payload.tool_names, payload.cert_names)
    classroom = Classroom(
        title=payload.title,
        slug=slug,
        description=payload.description,
        thumbnail_url=payload.thumbnail_url,
        price=payload.price,
        currency=payload.currency,
        category_id=payload.category_id,
        tags=tags,
        tools=tools,
        certificate_enabled=payload.certificate_enabled,
    )
    db.add(classroom)
    await db.commit()
    await db.refresh(classroom, attribute_names=["category", "tags", "tools"])
    return classroom


@router.get("/admin/classrooms", response_model=list[ClassroomRead])
async def list_classrooms_admin(
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Classroom]:
    query = (
        select(Classroom)
        .order_by(Classroom.created_at.desc())
        .options(
            selectinload(Classroom.category),
            selectinload(Classroom.tags),
            selectinload(Classroom.tools),
        )
    )
    return list(await db.scalars(query))


@router.get("/admin/classrooms/{classroom_id}", response_model=ClassroomDetailRead)
async def get_classroom_admin(
    classroom_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Classroom:
    return await _get_or_404(db, classroom_id)


@router.patch("/admin/classrooms/{classroom_id}", response_model=ClassroomRead)
async def update_classroom(
    classroom_id: UUID,
    payload: ClassroomUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Classroom:
    classroom = await _get_or_404(db, classroom_id)
    updates = payload.model_dump(exclude_unset=True)
    tag_names = updates.pop("tag_names", None)
    tool_names = updates.pop("tool_names", None)
    cert_names = updates.pop("cert_names", None)
    company_ids = updates.pop("company_ids", None)
    for field, value in updates.items():
        setattr(classroom, field, value)
    if tag_names is not None:
        classroom.tags = await get_or_create_tags(db, tag_names)
    merged_tools = await update_mixed_tools(db, classroom.tools, tool_names, cert_names)
    if merged_tools is not None:
        classroom.tools = merged_tools
    if company_ids is not None:
        partners = list(await db.scalars(select(Tool).where(Tool.id.in_(company_ids))))
        non_partners = [
            t
            for t in classroom.tools
            if t.kind not in (ToolKind.HIRING_PARTNER, ToolKind.FINANCING_PARTNER)
        ]
        classroom.tools = non_partners + partners
    await db.commit()
    await db.refresh(classroom, attribute_names=["category", "tags", "tools"])
    return classroom


@router.delete("/admin/classrooms/{classroom_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_classroom(
    classroom_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    classroom = await _get_or_404(db, classroom_id)

    # Orders/events/certificates/cart items referencing this classroom don't
    # cascade-delete, so check first and raise a clean 409 instead of letting
    # the FK constraint crash with a raw 500. (ClassroomCourse/ClassroomBatch
    # rows do cascade via the ORM relationship on Classroom.)
    blockers: list[str] = []

    order_count = await db.scalar(
        select(func.count(Order.id)).where(Order.classroom_id == classroom_id)
    )
    if order_count:
        blockers.append(f"{order_count} order(s)")

    event_count = await db.scalar(
        select(func.count(Event.id)).where(Event.classroom_id == classroom_id)
    )
    if event_count:
        blockers.append(f"{event_count} event(s)")

    certificate_count = await db.scalar(
        select(func.count(Certificate.id)).where(Certificate.classroom_id == classroom_id)
    )
    if certificate_count:
        blockers.append(f"{certificate_count} issued certificate(s)")

    cart_item_count = await db.scalar(
        select(func.count(CartItem.id)).where(CartItem.classroom_id == classroom_id)
    )
    if cart_item_count:
        blockers.append(f"{cart_item_count} cart item(s)")

    if blockers:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete: this classroom is still referenced by {'; '.join(blockers)}. Remove it from those first.",
        )

    await db.delete(classroom)
    await db.commit()


@router.post(
    "/admin/classrooms/{classroom_id}/items",
    response_model=ClassroomItemRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_classroom_item(
    classroom_id: UUID,
    payload: ClassroomItemAdd,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ClassroomCourse:
    classroom = await _get_or_404(db, classroom_id)
    course = await db.get(Course, payload.course_id)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    item = ClassroomCourse(classroom_id=classroom.id, course_id=course.id, order=payload.order)
    db.add(item)
    await db.commit()
    await db.refresh(item, attribute_names=["course"])
    await db.refresh(item.course, attribute_names=["category", "tags", "tools"])
    return item


@router.delete(
    "/admin/classrooms/{classroom_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def remove_classroom_item(
    classroom_id: UUID,
    item_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    item = await db.get(ClassroomCourse, item_id)
    if item is None or item.classroom_id != classroom_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    await db.delete(item)
    await db.commit()


@router.patch("/admin/classrooms/{classroom_id}/items/reorder", status_code=status.HTTP_204_NO_CONTENT)
async def reorder_classroom_items(
    classroom_id: UUID,
    items: list[ReorderItem],
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    for item in items:
        row = await db.get(ClassroomCourse, item.id)
        if row is not None and row.classroom_id == classroom_id:
            row.order = item.order
    await db.commit()


# --- Admin testimonials ---


@router.post(
    "/admin/classrooms/{classroom_id}/testimonials",
    response_model=ClassroomTestimonialRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_classroom_testimonial(
    classroom_id: UUID,
    payload: ClassroomTestimonialCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ClassroomTestimonial:
    classroom = await db.get(Classroom, classroom_id)
    if classroom is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")
    testimonial = ClassroomTestimonial(classroom_id=classroom.id, **payload.model_dump())
    db.add(testimonial)
    await db.commit()
    await db.refresh(testimonial)
    return testimonial


@router.patch(
    "/admin/classrooms/{classroom_id}/testimonials/{testimonial_id}",
    response_model=ClassroomTestimonialRead,
)
async def update_classroom_testimonial(
    classroom_id: UUID,
    testimonial_id: UUID,
    payload: ClassroomTestimonialUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ClassroomTestimonial:
    testimonial = await db.get(ClassroomTestimonial, testimonial_id)
    if testimonial is None or testimonial.classroom_id != classroom_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Testimonial not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(testimonial, field, value)
    await db.commit()
    await db.refresh(testimonial)
    return testimonial


@router.delete(
    "/admin/classrooms/{classroom_id}/testimonials/{testimonial_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_classroom_testimonial(
    classroom_id: UUID,
    testimonial_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    testimonial = await db.get(ClassroomTestimonial, testimonial_id)
    if testimonial is None or testimonial.classroom_id != classroom_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Testimonial not found")
    await db.delete(testimonial)
    await db.commit()


@router.patch(
    "/admin/classrooms/{classroom_id}/testimonials/reorder", status_code=status.HTTP_204_NO_CONTENT
)
async def reorder_classroom_testimonials(
    classroom_id: UUID,
    items: list[ReorderItem],
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    for item in items:
        row = await db.get(ClassroomTestimonial, item.id)
        if row is not None and row.classroom_id == classroom_id:
            row.order = item.order
    await db.commit()


# --- Admin batches ---


@router.post(
    "/admin/classrooms/{classroom_id}/batches",
    response_model=ClassroomBatchRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_classroom_batch(
    classroom_id: UUID,
    payload: ClassroomBatchCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ClassroomBatch:
    classroom = await db.get(Classroom, classroom_id)
    if classroom is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")
    batch = ClassroomBatch(classroom_id=classroom.id, **payload.model_dump())
    db.add(batch)
    await db.commit()
    await db.refresh(batch)
    return batch


@router.patch("/admin/classroom-batches/{batch_id}", response_model=ClassroomBatchRead)
async def update_classroom_batch(
    batch_id: UUID,
    payload: ClassroomBatchUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> ClassroomBatch:
    batch = await db.get(ClassroomBatch, batch_id)
    if batch is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(batch, field, value)
    await db.commit()
    await db.refresh(batch)
    return batch


@router.delete("/admin/classroom-batches/{batch_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_classroom_batch(
    batch_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    batch = await db.get(ClassroomBatch, batch_id)
    if batch is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")

    has_orders = await db.scalar(
        select(Order.id).where(Order.classroom_batch_id == batch_id).limit(1)
    )
    if has_orders:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete a batch that already has orders against it",
        )

    await db.delete(batch)
    await db.commit()


# --- Public catalog ---


@router.get("/catalog/classrooms", response_model=list[ClassroomCatalogItem])
async def list_classrooms_catalog(db: AsyncSession = Depends(get_db)) -> list[ClassroomCatalogItem]:
    course_count = func.count(ClassroomCourse.id).label("course_count")
    query = (
        select(Classroom, course_count)
        .outerjoin(ClassroomCourse, ClassroomCourse.classroom_id == Classroom.id)
        .where(Classroom.status == ClassroomStatus.PUBLISHED)
        .group_by(Classroom.id)
        .order_by(Classroom.created_at.desc())
        .options(selectinload(Classroom.category), selectinload(Classroom.tools))
    )
    rows = (await db.execute(query)).all()
    return [
        ClassroomCatalogItem(
            id=classroom.id,
            title=classroom.title,
            slug=classroom.slug,
            description=classroom.description,
            thumbnail_url=classroom.thumbnail_url,
            price=classroom.price,
            currency=classroom.currency,
            category=CategoryRead.model_validate(classroom.category) if classroom.category else None,
            course_count=count,
            tools=[ToolRead.model_validate(t) for t in classroom.tool_items],
            certs=[ToolRead.model_validate(t) for t in classroom.cert_items],
        )
        for classroom, count in rows
    ]


@router.get("/catalog/classrooms/{slug}", response_model=ClassroomCatalogDetail)
async def get_classroom_catalog(slug: str, db: AsyncSession = Depends(get_db)) -> ClassroomCatalogDetail:
    classroom = await db.scalar(
        select(Classroom)
        .where(Classroom.slug == slug, Classroom.status == ClassroomStatus.PUBLISHED)
        .options(*DETAIL_OPTIONS)
    )
    if classroom is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")

    published_courses = [
        CourseCatalogItem.from_course(item.course)
        for item in sorted(classroom.items, key=lambda i: i.order)
        if item.course.status == CourseStatus.PUBLISHED
    ]
    return ClassroomCatalogDetail(
        id=classroom.id,
        title=classroom.title,
        slug=classroom.slug,
        description=classroom.description,
        thumbnail_url=classroom.thumbnail_url,
        price=classroom.price,
        currency=classroom.currency,
        certificate_enabled=classroom.certificate_enabled,
        category=CategoryRead.model_validate(classroom.category) if classroom.category else None,
        tags=[TagRead.model_validate(tag) for tag in classroom.tags],
        tools=[ToolRead.model_validate(t) for t in classroom.tool_items],
        certs=[ToolRead.model_validate(t) for t in classroom.cert_items],
        courses=published_courses,
        batches=[ClassroomBatchRead.model_validate(b) for b in classroom.batches],
        testimonials=[
            ClassroomTestimonialRead.model_validate(t) for t in classroom.testimonials
        ],
        hiring_partners=[ToolRead.model_validate(t) for t in classroom.hiring_partners],
        financing_partners=[ToolRead.model_validate(t) for t in classroom.financing_partners],
        lead_form=LeadFormPublicRead(
            id=classroom.lead_form.id,
            name=classroom.lead_form.name,
            fields=[LeadFormFieldRead.model_validate(f) for f in classroom.lead_form.fields],
        )
        if classroom.lead_form
        else None,
        duration_text=classroom.duration_text,
        rating=classroom.rating,
        rating_count=classroom.rating_count,
        learners_count=classroom.learners_count,
        highlights=classroom.highlights,
        who_this_is_for=classroom.who_this_is_for,
        prerequisites=classroom.prerequisites,
        skills_covered=classroom.skills_covered,
        hero_stats=classroom.hero_stats,
        market_stats=classroom.market_stats,
        batch_profile=classroom.batch_profile,
        career_support_features=classroom.career_support_features,
        faqs=classroom.faqs,
        financing_note=classroom.financing_note,
        installment_amount=classroom.installment_amount,
        installment_months=classroom.installment_months,
        brochure_file_url=classroom.brochure_file_url,
        brochure_file_name=classroom.brochure_file_name,
    )
