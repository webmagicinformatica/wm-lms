from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.routes.subscriptions import get_plan_definition
from app.config import get_settings
from app.core.access import get_live_subscription, has_active_subscription, owned_enrollment_clauses
from app.core.deps import require_role
from app.database import get_db
from app.services.site_features import ensure_enrolment_open
from app.models.batch import BatchStatus
from app.models.cart_checkout import CartCheckout
from app.models.cart_item import CartItem
from app.models.course import Course, CourseStatus, Section, SectionLesson, SectionQuiz
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.lab import CourseLabAttachment
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.classroom import Classroom, ClassroomBatch, ClassroomStatus
from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionSource, SubscriptionStatus
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.models.user import Role, User
from app.schemas.cart import (
    CartCheckoutRequest,
    CartCheckoutResponse,
    CartCheckoutVerifyRequest,
    CartItemCreate,
    CartItemRead,
    CartRead,
)
from app.schemas.course import CourseCatalogItem
from app.schemas.classroom import ClassroomCatalogItem
from app.schemas.subscription_plan import SubscriptionPlanDefinitionRead
from app.schemas.taxonomy import CategoryRead
from app.services.cart import fulfill_cart_checkout
from app.services.enrollment import enroll_user, enroll_user_in_classroom
from app.services.mailer import trigger_email
from app.services.site_features import ensure_enabled, get_site_features
from app.services.razorpay_client import (
    cancel_subscription_best_effort,
    create_order_async as create_razorpay_order,
    create_subscription as create_razorpay_subscription,
    verify_payment_signature,
    verify_subscription_signature,
)

router = APIRouter(prefix="/api", tags=["cart"])

CART_ITEM_OPTIONS = (
    selectinload(CartItem.course).selectinload(Course.instructor),
    selectinload(CartItem.course).selectinload(Course.category),
    selectinload(CartItem.course).selectinload(Course.tags),
    selectinload(CartItem.course).selectinload(Course.tools),
    selectinload(CartItem.course)
    .selectinload(Course.sections)
    .selectinload(Section.lesson_links)
    .selectinload(SectionLesson.lesson),
    selectinload(CartItem.course)
    .selectinload(Course.sections)
    .selectinload(Section.quiz_links)
    .selectinload(SectionQuiz.quiz),
    selectinload(CartItem.course).selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
    selectinload(CartItem.classroom).selectinload(Classroom.category),
    selectinload(CartItem.classroom).selectinload(Classroom.items),
)


async def _validate_course_target(db: AsyncSession, user: User, course_id: UUID) -> Course:
    course = await db.get(
        Course,
        course_id,
        options=(
            selectinload(Course.instructor),
            selectinload(Course.category),
            selectinload(Course.tags),
            selectinload(Course.tools),
            selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson),
            selectinload(Course.sections).selectinload(Section.quiz_links).selectinload(SectionQuiz.quiz),
            selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab),
        ),
    )
    if course is None or course.status != CourseStatus.PUBLISHED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    # A PREMIUM enrollment (started on Premium) doesn't own the course, so it can still be bought.
    existing_enrollment = await db.scalar(
        select(Enrollment).where(
            Enrollment.user_id == user.id,
            Enrollment.course_id == course.id,
            *owned_enrollment_clauses(),
        )
    )
    if existing_enrollment is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already enrolled")

    if course.included_in_subscription and await has_active_subscription(db, user.id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Included in your subscription"
        )

    return course


async def _validate_classroom_target(
    db: AsyncSession, user: User, classroom_id: UUID, classroom_batch_id: UUID | None
) -> Classroom:
    classroom = await db.get(
        Classroom,
        classroom_id,
        options=(selectinload(Classroom.category), selectinload(Classroom.items)),
    )
    if classroom is None or classroom.status != ClassroomStatus.PUBLISHED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")

    if classroom_batch_id is not None:
        classroom_batch = await db.get(ClassroomBatch, classroom_batch_id)
        if (
            classroom_batch is None
            or classroom_batch.classroom_id != classroom.id
            or classroom_batch.status != BatchStatus.SCHEDULED
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or unavailable batch"
            )

    return classroom


async def _validate_plan_target(
    db: AsyncSession, user: User, plan: SubscriptionPlan
) -> SubscriptionPlanDefinition:
    if plan == SubscriptionPlan.TRIAL:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start the free trial from /pricing instead -- it doesn't need checkout",
        )
    existing = await get_live_subscription(db, user.id)
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already subscribed")

    plan_def = await get_plan_definition(db, plan)
    if plan_def is None or not plan_def.razorpay_plan_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Subscriptions are not configured yet",
        )
    return plan_def


async def _load_cart_items(db: AsyncSession, user_id: UUID) -> list[CartItem]:
    query = (
        select(CartItem)
        .where(CartItem.user_id == user_id)
        .options(*CART_ITEM_OPTIONS)
        .order_by(CartItem.created_at)
    )
    return list(await db.scalars(query))


async def _load_plan_defs(
    db: AsyncSession, items: list[CartItem]
) -> dict[SubscriptionPlan, SubscriptionPlanDefinition]:
    plans = {item.plan for item in items if item.plan is not None}
    if not plans:
        return {}
    rows = await db.scalars(
        select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan.in_(plans))
    )
    return {row.plan: row for row in rows}


def _cart_item_read(
    item: CartItem, plan_defs: dict[SubscriptionPlan, SubscriptionPlanDefinition]
) -> CartItemRead:
    if item.plan is not None:
        plan_def = plan_defs.get(item.plan)
        return CartItemRead(
            id=item.id,
            course=None,
            classroom=None,
            classroom_batch_id=None,
            plan=SubscriptionPlanDefinitionRead.model_validate(plan_def) if plan_def else None,
            added_at=item.created_at,
        )
    if item.course is not None:
        return CartItemRead(
            id=item.id,
            course=CourseCatalogItem.from_course(item.course),
            classroom=None,
            classroom_batch_id=None,
            plan=None,
            added_at=item.created_at,
        )
    return CartItemRead(
        id=item.id,
        course=None,
        classroom=ClassroomCatalogItem(
            id=item.classroom.id,
            title=item.classroom.title,
            slug=item.classroom.slug,
            description=item.classroom.description,
            thumbnail_url=item.classroom.thumbnail_url,
            price=item.classroom.price,
            currency=item.classroom.currency,
            category=CategoryRead.model_validate(item.classroom.category) if item.classroom.category else None,
            course_count=len(item.classroom.items),
        ),
        classroom_batch_id=item.classroom_batch_id,
        plan=None,
        added_at=item.created_at,
    )


def _item_price_currency(
    item: CartItem, plan_defs: dict[SubscriptionPlan, SubscriptionPlanDefinition]
) -> tuple[Decimal, str]:
    if item.plan is not None:
        plan_def = plan_defs[item.plan]
        return plan_def.price, plan_def.currency
    target = item.course if item.course is not None else item.classroom
    return target.price, target.currency


def _item_target(item: CartItem) -> Course | Classroom:
    return item.course if item.course is not None else item.classroom


def _order_items(items: list[CartItem]) -> list[CartItem]:
    return [item for item in items if item.plan is None]


def _cart_currency(items: list[CartItem]) -> str | None:
    order_items = _order_items(items)
    return _item_target(order_items[0]).currency if order_items else None


def _build_cart_read(
    items: list[CartItem],
    plan_defs: dict[SubscriptionPlan, SubscriptionPlanDefinition],
    courses_free: bool = False,
) -> CartRead:
    item_reads = [_cart_item_read(item, plan_defs) for item in items]
    order_items = _order_items(items)
    plan_item = next((item for item in items if item.plan is not None), None)

    orders_subtotal = sum(
        (
            Decimal("0") if courses_free and item.course_id is not None else _item_price_currency(item, plan_defs)[0]
            for item in order_items
        ),
        Decimal("0"),
    )
    plan_subtotal = _item_price_currency(plan_item, plan_defs)[0] if plan_item is not None else None
    if order_items:
        currency = _item_price_currency(order_items[0], plan_defs)[1]
    elif plan_item is not None:
        currency = _item_price_currency(plan_item, plan_defs)[1]
    else:
        currency = "INR"

    return CartRead(
        items=item_reads,
        item_count=len(item_reads),
        orders_subtotal=orders_subtotal,
        plan_subtotal=plan_subtotal,
        currency=currency,
    )


@router.get("/cart", response_model=CartRead)
async def get_cart(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CartRead:
    items = await _load_cart_items(db, user.id)
    plan_defs = await _load_plan_defs(db, items)
    return _build_cart_read(items, plan_defs, (await get_site_features(db)).all_courses_free)


async def _ensure_items_allowed(db: AsyncSession, user: User, *, plan: bool, classroom: bool) -> None:
    """Applies the Admin > Site features switches to cart contents."""
    features = await get_site_features(db)
    if plan:
        ensure_enabled(features, "subscriptions", user)
    if classroom:
        ensure_enabled(features, "live_training", user)


@router.post("/cart/items", response_model=CartItemRead, status_code=status.HTTP_201_CREATED)
async def add_cart_item(
    payload: CartItemCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CartItemRead:
    await ensure_enrolment_open(db, user)  # P6-22
    existing_items = await _load_cart_items(db, user.id)
    await _ensure_items_allowed(
        db,
        user,
        plan=payload.plan is not None,
        classroom=payload.classroom_id is not None,
    )

    if payload.plan is not None:
        if any(item.plan is not None for item in existing_items):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A subscription is already in your cart",
            )
        plan_def = await _validate_plan_target(db, user, payload.plan)
        item = CartItem(user_id=user.id, plan=payload.plan)
        db.add(item)
        await db.commit()
        return CartItemRead(
            id=item.id,
            course=None,
            classroom=None,
            classroom_batch_id=None,
            plan=SubscriptionPlanDefinitionRead.model_validate(plan_def),
            added_at=item.created_at,
        )

    existing_currency = _cart_currency(existing_items)

    if payload.course_id is not None:
        course = await _validate_course_target(db, user, payload.course_id)
        if any(item.course_id == course.id for item in existing_items):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already in cart")
        if existing_currency is not None and course.currency != existing_currency:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Cart items must share one currency"
            )
        item = CartItem(user_id=user.id, course_id=course.id)
        db.add(item)
        await db.commit()
        return CartItemRead(
            id=item.id,
            course=CourseCatalogItem.from_course(course),
            classroom=None,
            classroom_batch_id=None,
            plan=None,
            added_at=item.created_at,
        )

    classroom = await _validate_classroom_target(db, user, payload.classroom_id, payload.classroom_batch_id)
    if any(item.classroom_id == classroom.id for item in existing_items):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already in cart")
    if existing_currency is not None and classroom.currency != existing_currency:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cart items must share one currency"
        )
    item = CartItem(user_id=user.id, classroom_id=classroom.id, classroom_batch_id=payload.classroom_batch_id)
    db.add(item)
    await db.commit()
    return CartItemRead(
        id=item.id,
        course=None,
        classroom=ClassroomCatalogItem(
            id=classroom.id,
            title=classroom.title,
            slug=classroom.slug,
            description=classroom.description,
            thumbnail_url=classroom.thumbnail_url,
            price=classroom.price,
            currency=classroom.currency,
            category=CategoryRead.model_validate(classroom.category) if classroom.category else None,
            course_count=len(classroom.items),
        ),
        classroom_batch_id=item.classroom_batch_id,
        plan=None,
        added_at=item.created_at,
    )


@router.delete("/cart/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_cart_item(
    item_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> None:
    item = await db.get(CartItem, item_id)
    if item is None or item.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")

    if item.plan is not None:
        # A plan cart item and its CREATED Subscription are two views of the
        # same pending checkout (see _checkout_plan_item) -- removing one
        # from the cart must cancel the other, mirroring what cancelling
        # from the profile page does to this cart item.
        pending_subscription = await db.scalar(
            select(Subscription).where(
                Subscription.user_id == user.id,
                Subscription.plan == item.plan,
                Subscription.status == SubscriptionStatus.CREATED,
            )
        )
        if pending_subscription is not None:
            if pending_subscription.source == SubscriptionSource.RAZORPAY:
                cancel_subscription_best_effort(pending_subscription.razorpay_subscription_id)
            pending_subscription.status = SubscriptionStatus.CANCELLED
            pending_subscription.cancelled_at = datetime.now(timezone.utc)
    else:
        # Same idea for a course/classroom that has a checkout started but
        # never paid for -- a one-time Razorpay Order has no live mandate to
        # cancel on their end (it just expires unused), so this only needs
        # to update our own records.
        pending_order = await db.scalar(
            select(Order).where(
                Order.user_id == user.id,
                Order.course_id == item.course_id,
                Order.classroom_id == item.classroom_id,
                Order.status == OrderStatus.CREATED,
            )
        )
        if pending_order is not None:
            pending_order.status = OrderStatus.CANCELLED
            if pending_order.cart_checkout_id is not None:
                still_pending = await db.scalar(
                    select(Order.id).where(
                        Order.cart_checkout_id == pending_order.cart_checkout_id,
                        Order.status == OrderStatus.CREATED,
                        Order.id != pending_order.id,
                    )
                )
                if still_pending is None:
                    checkout = await db.get(CartCheckout, pending_order.cart_checkout_id)
                    if checkout is not None and checkout.status == OrderStatus.CREATED:
                        checkout.status = OrderStatus.CANCELLED

    await db.delete(item)
    await db.commit()


async def _checkout_plan_item(db: AsyncSession, user: User, item: CartItem) -> CartCheckoutResponse:
    # The cart item stays put through the whole pending phase (deleted only
    # on successful verification or explicit removal -- see
    # _verify_plan_checkout / remove_cart_item), so re-hitting checkout for
    # the same pending item (e.g. reopening the Razorpay modal after a
    # dismiss) must resume the existing CREATED subscription rather than
    # creating a second one on Razorpay's side.
    existing = await db.scalar(
        select(Subscription).where(
            Subscription.user_id == user.id,
            Subscription.plan == item.plan,
            Subscription.status == SubscriptionStatus.CREATED,
            Subscription.source == SubscriptionSource.RAZORPAY,
        )
    )
    if existing is not None:
        subscription = existing
    else:
        plan_def = await _validate_plan_target(db, user, item.plan)
        razorpay_subscription = create_razorpay_subscription(
            plan_def.razorpay_plan_id, notes={"user_id": str(user.id)}
        )
        subscription = Subscription(
            user_id=user.id,
            plan=item.plan,
            status=SubscriptionStatus.CREATED,
            source=SubscriptionSource.RAZORPAY,
            razorpay_subscription_id=razorpay_subscription["id"],
            amount=plan_def.price,
            currency=plan_def.currency,
        )
        db.add(subscription)
        await db.commit()
        await db.refresh(subscription)

    settings = get_settings()
    return CartCheckoutResponse(
        status="pending",
        checkout_id=subscription.id,
        amount=subscription.amount,
        currency=subscription.currency,
        razorpay_subscription_id=subscription.razorpay_subscription_id,
        razorpay_key_id=settings.razorpay_key_id,
    )


def _order_item_signature(item: CartItem) -> tuple[UUID | None, UUID | None, UUID | None]:
    return (item.course_id, item.classroom_id, item.classroom_batch_id)


async def _checkout_order_items(
    db: AsyncSession, user: User, order_items: list[CartItem]
) -> CartCheckoutResponse:
    validated: list[tuple[CartItem, Course | Classroom]] = []
    currency: str | None = None
    for item in order_items:
        if item.course_id is not None:
            target = await _validate_course_target(db, user, item.course_id)
        else:
            target = await _validate_classroom_target(db, user, item.classroom_id, item.classroom_batch_id)
        if currency is None:
            currency = target.currency
        elif target.currency != currency:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Cart items use different currencies"
            )
        validated.append((item, target))

    current_signature = {_order_item_signature(item) for item, _ in validated}
    free_mode = (await get_site_features(db)).all_courses_free

    # Resume a still-pending checkout for the same items (e.g. the user
    # reopened the Razorpay modal after dismissing it) instead of minting a
    # second Razorpay order for them. If the cart has changed since that
    # checkout was started, it no longer reflects what's about to be paid
    # for -- cancel it and start clean.
    existing_checkout = await db.scalar(
        select(CartCheckout)
        .where(CartCheckout.user_id == user.id, CartCheckout.status == OrderStatus.CREATED)
        .order_by(CartCheckout.created_at.desc())
    )
    if existing_checkout is not None:
        existing_orders = list(
            await db.scalars(
                select(Order).where(
                    Order.cart_checkout_id == existing_checkout.id, Order.status == OrderStatus.CREATED
                )
            )
        )
        existing_signature = {
            (order.course_id, order.classroom_id, order.classroom_batch_id) for order in existing_orders
        }
        if existing_orders and existing_signature == current_signature and not free_mode:
            razorpay_payment = await db.scalar(
                select(RazorpayPayment).where(RazorpayPayment.cart_checkout_id == existing_checkout.id)
            )
            if razorpay_payment is not None:
                settings = get_settings()
                return CartCheckoutResponse(
                    status="pending",
                    checkout_id=existing_checkout.id,
                    amount=existing_checkout.amount,
                    currency=existing_checkout.currency,
                    razorpay_order_id=razorpay_payment.razorpay_order_id,
                    razorpay_key_id=settings.razorpay_key_id,
                )
        for order in existing_orders:
            order.status = OrderStatus.CANCELLED
        existing_checkout.status = OrderStatus.CANCELLED
        await db.commit()

    checkout = CartCheckout(
        user_id=user.id,
        amount=Decimal("0"),
        currency=currency,
        status=OrderStatus.CREATED,
        payment_method=PaymentMethod.FREE,
    )
    db.add(checkout)
    await db.flush()

    paid_total = Decimal("0")
    for item, target in validated:
        is_course = item.course_id is not None
        # "All courses free" (Admin > Site features) prices courses at 0
        # without touching the stored price.
        price = Decimal("0") if is_course and free_mode else target.price
        free = price == 0
        order = Order(
            user_id=user.id,
            course_id=target.id if is_course else None,
            classroom_id=target.id if not is_course else None,
            amount=price,
            currency=target.currency,
            classroom_batch_id=item.classroom_batch_id if not is_course else None,
            cart_checkout_id=checkout.id,
            status=OrderStatus.PAID if free else OrderStatus.CREATED,
            payment_method=PaymentMethod.FREE if free else PaymentMethod.RAZORPAY,
            paid_at=datetime.now(timezone.utc) if free else None,
        )
        db.add(order)
        await db.flush()
        if free:
            if is_course:
                await enroll_user(db, user.id, target.id, EnrollmentSource.FREE, order_id=order.id)
            else:
                await enroll_user_in_classroom(
                    db,
                    user.id,
                    target,
                    EnrollmentSource.FREE,
                    order_id=order.id,
                    classroom_batch_id=order.classroom_batch_id,
                )
            # Fulfilled instantly -- nothing left pending for this item.
            await db.delete(item)
        else:
            paid_total += price

    if paid_total == 0:
        checkout.status = OrderStatus.PAID
        checkout.payment_method = PaymentMethod.FREE
        checkout.paid_at = datetime.now(timezone.utc)
        await db.commit()
        return CartCheckoutResponse(status="free", checkout_id=checkout.id, amount=Decimal("0"), currency=currency)

    checkout.amount = paid_total
    checkout.payment_method = PaymentMethod.RAZORPAY
    await db.commit()

    amount_paise = int(paid_total * 100)
    razorpay_order = await create_razorpay_order(amount_paise, currency, receipt=str(checkout.id))

    razorpay_payment = RazorpayPayment(
        cart_checkout_id=checkout.id,
        razorpay_order_id=razorpay_order["id"],
        status=RazorpayPaymentStatus.CREATED,
        raw_payload=razorpay_order,
    )
    db.add(razorpay_payment)
    await db.commit()

    settings = get_settings()
    return CartCheckoutResponse(
        status="pending",
        checkout_id=checkout.id,
        amount=paid_total,
        currency=currency,
        razorpay_order_id=razorpay_order["id"],
        razorpay_key_id=settings.razorpay_key_id,
    )


@router.post("/cart/checkout", response_model=CartCheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout_cart(
    payload: CartCheckoutRequest | None = None,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CartCheckoutResponse:
    await ensure_enrolment_open(db, user)  # P6-22
    items = await _load_cart_items(db, user.id)
    if not items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")
    # Items may have been added before an admin switched an area off.
    await _ensure_items_allowed(
        db,
        user,
        plan=any(item.plan is not None for item in items),
        classroom=any(item.classroom_id is not None for item in items),
    )

    plan_item = next((item for item in items if item.plan is not None), None)
    order_items = _order_items(items)

    kind = payload.kind if payload is not None else None
    if kind is None:
        # A cart mixing a subscription with courses/classrooms is two
        # independent Razorpay checkouts -- the caller must say which one.
        # A homogeneous cart can only mean one thing, so infer it for them.
        if plan_item is not None and order_items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your cart has both a subscription and courses/classrooms -- specify which to check out",
            )
        kind = "plan" if plan_item is not None else "orders"

    if kind == "plan":
        if plan_item is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No subscription in your cart")
        return await _checkout_plan_item(db, user, plan_item)

    if not order_items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No courses or classrooms in your cart")
    return await _checkout_order_items(db, user, order_items)


async def _verify_plan_checkout(
    db: AsyncSession, user: User, subscription_id: UUID, payload: CartCheckoutVerifyRequest
) -> CartCheckoutResponse:
    subscription = await db.get(Subscription, subscription_id)
    if subscription is None or subscription.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found")

    is_valid = verify_subscription_signature(
        payload.razorpay_subscription_id, payload.razorpay_payment_id, payload.razorpay_signature
    )
    if not is_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Signature verification failed")

    subscription.status = SubscriptionStatus.ACTIVE

    cart_item = await db.scalar(
        select(CartItem).where(CartItem.user_id == user.id, CartItem.plan == subscription.plan)
    )
    if cart_item is not None:
        await db.delete(cart_item)

    await db.commit()
    await db.refresh(subscription)
    trigger_email(
        "subscription_started",
        user.email,
        {
            "user_name": user.name,
            "plan_name": subscription.plan.value.title(),
            "amount": str(subscription.amount),
            "currency": subscription.currency,
        },
    )
    return CartCheckoutResponse(
        status="paid",
        checkout_id=subscription.id,
        amount=subscription.amount,
        currency=subscription.currency,
    )


async def _verify_order_checkout(
    db: AsyncSession, user: User, checkout_id: UUID, payload: CartCheckoutVerifyRequest
) -> CartCheckoutResponse:
    checkout = await db.get(CartCheckout, checkout_id)
    if checkout is None or checkout.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Checkout not found")

    razorpay_payment = await db.scalar(
        select(RazorpayPayment).where(RazorpayPayment.cart_checkout_id == checkout.id)
    )
    if razorpay_payment is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Not a Razorpay checkout")
    # A valid signature from another payment must not mark this checkout paid.
    if payload.razorpay_order_id != razorpay_payment.razorpay_order_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment doesn't match this checkout")

    is_valid = verify_payment_signature(
        payload.razorpay_order_id, payload.razorpay_payment_id, payload.razorpay_signature
    )
    if not is_valid:
        checkout.status = OrderStatus.FAILED
        razorpay_payment.status = RazorpayPaymentStatus.FAILED
        await db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Signature verification failed")

    razorpay_payment.razorpay_payment_id = payload.razorpay_payment_id
    razorpay_payment.razorpay_signature = payload.razorpay_signature
    razorpay_payment.status = RazorpayPaymentStatus.CAPTURED
    await db.commit()

    await fulfill_cart_checkout(db, checkout)

    return CartCheckoutResponse(
        status="paid", checkout_id=checkout.id, amount=checkout.amount, currency=checkout.currency
    )


@router.post("/cart/checkout/{checkout_id}/verify", response_model=CartCheckoutResponse)
async def verify_cart_checkout(
    checkout_id: UUID,
    payload: CartCheckoutVerifyRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CartCheckoutResponse:
    if payload.razorpay_subscription_id is not None:
        return await _verify_plan_checkout(db, user, checkout_id, payload)
    return await _verify_order_checkout(db, user, checkout_id, payload)
