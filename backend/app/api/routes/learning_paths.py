import uuid
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import get_settings
from app.core.deps import get_current_user_optional, require_role
from app.core.slugify import slugify
from app.database import get_db
from app.services.site_features import ensure_enrolment_open, get_site_features, require_feature
from app.models.course import Course, CourseStatus, Section, SectionLesson, SectionQuiz
from app.models.lab import CourseLabAttachment
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus
from app.models.milestone import Milestone, MilestoneTriggerType
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus
from app.models.user import Role, User
from app.schemas.course import ReorderItem
from app.schemas.learning_path import (
    CourseTopicPath,
    LearningPathCatalogDetail,
    LearningPathCatalogItem,
    LearningPathCreate,
    LearningPathDetailRead,
    LearningPathItemAdd,
    LearningPathItemRead,
    LearningPathItemUpdate,
    LearningPathMilestonePublic,
    LearningPathRead,
    LearningPathUpdate,
    PathOfferRead,
    PathOrderCreate,
)
from app.schemas.order import OrderCreateResponse
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead
from app.services.catalog_course_items import path_course_item
from app.services.course_progress import ItemCounts, completed_counts
from app.services.enrollment import fulfill_order
from app.services.path_purchase import order_lines, path_offer, reusable_order
from app.services.razorpay_client import create_order_async as create_razorpay_order
from app.services.taxonomy import create_mixed_tools, get_or_create_tags, update_mixed_tools
from app.services.enrollment_stats import learning_path_learner_counts
from app.services.topic_path import topic_path_for_course

router = APIRouter(prefix="/api", tags=["learning-paths"])

DETAIL_OPTIONS = (
    selectinload(LearningPath.items).selectinload(LearningPathCourse.course).selectinload(Course.instructor),
    selectinload(LearningPath.items).selectinload(LearningPathCourse.course).selectinload(Course.category),
    selectinload(LearningPath.items).selectinload(LearningPathCourse.course).selectinload(Course.tags),
    selectinload(LearningPath.items).selectinload(LearningPathCourse.course).selectinload(Course.tools),
    selectinload(LearningPath.items)
    .selectinload(LearningPathCourse.course)
    .selectinload(Course.sections)
    .selectinload(Section.lesson_links)
    .selectinload(SectionLesson.lesson),
    selectinload(LearningPath.items)
    .selectinload(LearningPathCourse.course)
    .selectinload(Course.sections)
    .selectinload(Section.quiz_links)
    .selectinload(SectionQuiz.quiz),
    selectinload(LearningPath.items)
    .selectinload(LearningPathCourse.course)
    .selectinload(Course.lab_attachments)
    .selectinload(CourseLabAttachment.lab),
    selectinload(LearningPath.category),
    selectinload(LearningPath.tags),
    selectinload(LearningPath.tools),
)


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title) or "learning-path"
    slug = base
    while await db.scalar(select(LearningPath).where(LearningPath.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def _get_or_404(db: AsyncSession, path_id: UUID) -> LearningPath:
    path = await db.get(LearningPath, path_id, options=DETAIL_OPTIONS)
    if path is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning path not found")
    return path


# --- Admin curation ---


@router.post(
    "/admin/learning-paths", response_model=LearningPathRead, status_code=status.HTTP_201_CREATED
)
async def create_learning_path(
    payload: LearningPathCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LearningPath:
    slug = payload.slug or await _unique_slug(db, payload.title)
    tags = await get_or_create_tags(db, payload.tag_names)
    tools = await create_mixed_tools(db, payload.tool_names, payload.cert_names)
    path = LearningPath(
        title=payload.title,
        slug=slug,
        description=payload.description,
        thumbnail_url=payload.thumbnail_url,
        kind=payload.kind,
        category_id=payload.category_id,
        tags=tags,
        tools=tools,
        job_roles=[r.model_dump() for r in payload.job_roles or []],
        job_keywords=payload.job_keywords or [],
    )
    db.add(path)
    await db.commit()
    await db.refresh(path, attribute_names=["category", "tags", "tools"])
    return path


@router.get("/admin/learning-paths", response_model=list[LearningPathRead])
async def list_learning_paths_admin(
    kind: LearningPathKind | None = None,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[LearningPath]:
    query = (
        select(LearningPath)
        .order_by(LearningPath.created_at.desc())
        .options(
            selectinload(LearningPath.category),
            selectinload(LearningPath.tags),
            selectinload(LearningPath.tools),
        )
    )
    if kind is not None:
        query = query.where(LearningPath.kind == kind)
    return list(await db.scalars(query))


@router.get("/admin/learning-paths/{path_id}", response_model=LearningPathDetailRead)
async def get_learning_path_admin(
    path_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LearningPath:
    return await _get_or_404(db, path_id)


@router.patch("/admin/learning-paths/{path_id}", response_model=LearningPathRead)
async def update_learning_path(
    path_id: UUID,
    payload: LearningPathUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LearningPath:
    path = await _get_or_404(db, path_id)
    updates = payload.model_dump(exclude_unset=True)
    tag_names = updates.pop("tag_names", None)
    tool_names = updates.pop("tool_names", None)
    cert_names = updates.pop("cert_names", None)
    for field in ("job_roles", "job_keywords"):
        if field in updates and updates[field] is None:
            updates.pop(field)  # non-nullable columns: null means "leave as is"
    for field, value in updates.items():
        setattr(path, field, value)
    if path.price is not None and path.kind != LearningPathKind.CAREER_TRACK:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Only career tracks can be sold as a whole. Clear the price first.",
        )
    if tag_names is not None:
        path.tags = await get_or_create_tags(db, tag_names)
    merged_tools = await update_mixed_tools(db, path.tools, tool_names, cert_names)
    if merged_tools is not None:
        path.tools = merged_tools
    await db.commit()
    await db.refresh(path, attribute_names=["category", "tags", "tools"])
    return path


@router.delete("/admin/learning-paths/{path_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_learning_path(
    path_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    path = await _get_or_404(db, path_id)
    if await db.scalar(select(Order.id).where(Order.learning_path_id == path.id).limit(1)) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete: people have bought (or started to buy) this path. Unpublish it instead.",
        )
    await db.delete(path)
    await db.commit()


@router.post(
    "/admin/learning-paths/{path_id}/items",
    response_model=LearningPathItemRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_learning_path_item(
    path_id: UUID,
    payload: LearningPathItemAdd,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LearningPathCourse:
    path = await _get_or_404(db, path_id)
    course = await db.get(Course, payload.course_id)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    item = LearningPathCourse(
        learning_path_id=path.id,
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
    "/admin/learning-paths/{path_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def remove_learning_path_item(
    path_id: UUID,
    item_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    item = await db.get(LearningPathCourse, item_id)
    if item is None or item.learning_path_id != path_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    await db.delete(item)
    await db.commit()


@router.patch(
    "/admin/learning-paths/{path_id}/items/reorder", status_code=status.HTTP_204_NO_CONTENT
)
async def reorder_learning_path_items(
    path_id: UUID,
    items: list[ReorderItem],
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    for item in items:
        row = await db.get(LearningPathCourse, item.id)
        if row is not None and row.learning_path_id == path_id:
            row.order = item.order
    await db.commit()


@router.patch(
    "/admin/learning-paths/{path_id}/items/{item_id}",
    response_model=LearningPathItemRead,
)
async def update_learning_path_item(
    path_id: UUID,
    item_id: UUID,
    payload: LearningPathItemUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LearningPathCourse:
    """Sets the roadmap stage label shown above this course on the public
    page (blank clears it)."""
    item = await db.get(LearningPathCourse, item_id)
    if item is None or item.learning_path_id != path_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    if "stage" in payload.model_fields_set:
        item.stage = (payload.stage or "").strip() or None
    await db.commit()
    await db.refresh(item, attribute_names=["course"])
    await db.refresh(item.course, attribute_names=["category", "tags", "tools"])
    return item


# --- Public catalog ---


@router.get("/catalog/learning-paths", response_model=list[LearningPathCatalogItem], dependencies=[Depends(require_feature("courses"))])
async def list_learning_paths_catalog(
    kind: LearningPathKind | None = Query(default=None, description="Filter to TECHNOLOGY or CAREER_TRACK paths"),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    # Counts only courses a visitor can take now (not drafts or coming-soon).
    course_count = func.count(Course.id).label("course_count")
    query = (
        select(LearningPath, course_count)
        .outerjoin(LearningPathCourse, LearningPathCourse.learning_path_id == LearningPath.id)
        .outerjoin(
            Course, (Course.id == LearningPathCourse.course_id) & (Course.status == CourseStatus.PUBLISHED)
        )
        .where(LearningPath.status == LearningPathStatus.PUBLISHED)
        .group_by(LearningPath.id)
        .order_by(LearningPath.created_at.desc())
        .options(selectinload(LearningPath.category), selectinload(LearningPath.tools))
    )
    if kind is not None:
        query = query.where(LearningPath.kind == kind)
    rows = (await db.execute(query)).all()
    learners = await learning_path_learner_counts(db, [path.id for path, _ in rows])
    all_free = (await get_site_features(db)).all_courses_free
    return [
        LearningPathCatalogItem(
            id=path.id,
            title=path.title,
            slug=path.slug,
            description=path.description,
            thumbnail_url=path.thumbnail_url,
            kind=path.kind,
            course_count=count,
            price=path.price if path.kind == LearningPathKind.CAREER_TRACK and count and not all_free else None,
            learner_count=learners.get(path.id, 0),
            category=CategoryRead.model_validate(path.category) if path.category else None,
            tools=[ToolRead.model_validate(t) for t in path.tool_items],
            certs=[ToolRead.model_validate(t) for t in path.cert_items],
        )
        for path, count in rows
    ]


@router.get("/catalog/learning-paths/{slug}", response_model=LearningPathCatalogDetail, dependencies=[Depends(require_feature("courses"))])
async def get_learning_path_catalog(
    slug: str,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
) -> dict:
    path = await db.scalar(
        select(LearningPath)
        .where(LearningPath.slug == slug, LearningPath.status == LearningPathStatus.PUBLISHED)
        .options(*DETAIL_OPTIONS)
    )
    if path is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning path not found")

    # Coming-soon courses are listed too (flagged via coming_soon), so a path
    # shows its whole planned course list.
    published_items = [
        item
        for item in sorted(path.items, key=lambda i: i.order)
        if item.course.status in (CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)
    ]

    done_by_course = (
        await completed_counts(db, user.id, [item.course.id for item in published_items])
        if user is not None
        else {}
    )

    published_courses = [
        path_course_item(item, done_by_course.get(item.course.id, ItemCounts()) if user is not None else None)
        for item in published_items
    ]
    milestones = list(
        await db.scalars(
            select(Milestone)
            .where(
                Milestone.trigger_type == MilestoneTriggerType.LEARNING_PATH_COMPLETED,
                (Milestone.learning_path_id == path.id) | (Milestone.learning_path_id.is_(None)),
            )
            .order_by(Milestone.points, Milestone.created_at)
        )
    )
    offer = await path_offer(db, path, user)
    return LearningPathCatalogDetail(
        id=path.id,
        title=path.title,
        slug=path.slug,
        description=path.description,
        thumbnail_url=path.thumbnail_url,
        kind=path.kind,
        category=CategoryRead.model_validate(path.category) if path.category else None,
        tags=[TagRead.model_validate(tag) for tag in path.tags],
        tools=[ToolRead.model_validate(t) for t in path.tool_items],
        certs=[ToolRead.model_validate(t) for t in path.cert_items],
        courses=published_courses,
        outcomes=path.outcomes or [],
        audience=path.audience,
        prerequisites=path.prerequisites,
        faqs=path.faqs or [],
        milestones=[LearningPathMilestonePublic.model_validate(m, from_attributes=True) for m in milestones],
        learner_count=(await learning_path_learner_counts(db, [path.id])).get(path.id, 0),
        offer=PathOfferRead(
            state=offer.state,
            price=offer.price,
            credit=offer.credit,
            payable=offer.payable,
            currency=offer.currency,
            courses_total=offer.courses_total,
            remaining_total=offer.remaining_total,
            open_count=len(offer.open_courses),
            coming_soon_count=len(offer.courses) - len(offer.open_courses),
            owned_count=len(offer.owned_ids),
        )
        if offer
        else None,
    )


@router.post("/learning-paths/{path_id}/order", response_model=OrderCreateResponse, status_code=status.HTTP_201_CREATED)
async def order_learning_path(
    path_id: UUID,
    payload: PathOrderCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> OrderCreateResponse:
    """Starts buying a whole career path (CP-01), or adds its remaining courses
    at once when the learner has nothing left to pay. Paying is confirmed by
    the same verify call, webhook and reconcile loop as any other order."""
    await ensure_enrolment_open(db, user)
    path = await db.get(LearningPath, path_id)
    if path is None or path.status != LearningPathStatus.PUBLISHED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning path not found")
    # One at a time per learner, so a double click can't make two ₹0 orders.
    await db.execute(select(func.pg_advisory_xact_lock(func.hashtext(f"path-order:{user.id}"))))
    offer = await path_offer(db, path, user)
    if offer is None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This path isn't sold as a whole right now.")
    if offer.state == "owned":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already owned")
    if payload.expected_amount != offer.payable:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Price changed")

    if offer.state == "claim":
        order = Order(
            user_id=user.id, learning_path_id=path.id, amount=0, currency=offer.currency,
            status=OrderStatus.PAID, payment_method=PaymentMethod.FREE, paid_at=datetime.now(timezone.utc),
        )
        db.add(order)
        await db.flush()
        for line in order_lines(offer):
            line.order_id = order.id
            db.add(line)
        await db.flush()
        await fulfill_order(db, order)
        return OrderCreateResponse(status="free", order_id=order.id, amount=order.amount, currency=order.currency)

    key_id = get_settings().razorpay_key_id
    pending = await reusable_order(db, user.id, path.id, offer)
    if pending is not None:
        razorpay_id = await db.scalar(
            select(RazorpayPayment.razorpay_order_id).where(RazorpayPayment.order_id == pending.id)
        )
        if razorpay_id is not None:
            return OrderCreateResponse(
                status="pending", order_id=pending.id, amount=pending.amount, currency=pending.currency,
                razorpay_order_id=razorpay_id, razorpay_key_id=key_id,
            )

    order = Order(
        user_id=user.id, learning_path_id=path.id, amount=offer.payable, currency=offer.currency,
        status=OrderStatus.CREATED, payment_method=PaymentMethod.RAZORPAY,
    )
    db.add(order)
    await db.flush()
    for line in order_lines(offer):
        line.order_id = order.id
        db.add(line)
    razorpay_order = await create_razorpay_order(int(offer.payable * 100), offer.currency, receipt=str(order.id))
    db.add(
        RazorpayPayment(
            order_id=order.id,
            razorpay_order_id=razorpay_order["id"],
            status=RazorpayPaymentStatus.CREATED,
            raw_payload=razorpay_order,
        )
    )
    await db.commit()
    return OrderCreateResponse(
        status="pending", order_id=order.id, amount=order.amount, currency=order.currency,
        razorpay_order_id=razorpay_order["id"], razorpay_key_id=key_id,
    )


@router.get(
    "/catalog/courses/{slug}/topic-path",
    response_model=CourseTopicPath | None,
    dependencies=[Depends(require_feature("courses"))],
)
async def get_course_topic_path(slug: str, db: AsyncSession = Depends(get_db)) -> CourseTopicPath | None:
    """The topic path a public course belongs to and its first course (SEO-10). null when
    the course is on no published topic path; 404 for a course visitors can't see."""
    course = await db.scalar(
        select(Course).where(Course.slug == slug, Course.status.in_((CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)))
    )
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    found = await topic_path_for_course(db, course.id)
    return CourseTopicPath(**found.__dict__) if found else None
