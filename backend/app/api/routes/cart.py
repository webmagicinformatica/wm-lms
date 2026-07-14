from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.routes.subscriptions import get_plan_definition
from app.config import get_settings
from app.core.access import get_live_subscription, has_active_subscription
from app.core.deps import require_role
from app.database import get_db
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
from app.services.razorpay_client import (
    create_order as create_razorpay_order,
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

    existing_enrollment = await db.scalar(
        select(Enrollment).where(
            Enrollment.user_id == user.id,
            Enrollment.course_id == course.id,
            Enrollment.status == EnrollmentStatus.ACTIVE,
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


def _cart_currency(items: list[CartItem]) -> str | None:
    return _item_target(items[0]).currency if items else None


def _build_cart_read(
    items: list[CartItem], plan_defs: dict[SubscriptionPlan, SubscriptionPlanDefinition]
) -> CartRead:
    item_reads = [_cart_item_read(item, plan_defs) for item in items]
    total = sum((_item_price_currency(item, plan_defs)[0] for item in items), Decimal("0"))
    currency = _item_price_currency(items[0], plan_defs)[1] if items else "INR"
    return CartRead(items=item_reads, item_count=len(item_reads), total_amount=total, currency=currency)


@router.get("/cart", response_model=CartRead)
async def get_cart(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CartRead:
    items = await _load_cart_items(db, user.id)
    plan_defs = await _load_plan_defs(db, items)
    return _build_cart_read(items, plan_defs)


@router.post("/cart/items", response_model=CartItemRead, status_code=status.HTTP_201_CREATED)
async def add_cart_item(
    payload: CartItemCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CartItemRead:
    existing_items = await _load_cart_items(db, user.id)

    if payload.plan is not None:
        if existing_items:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A subscription can't be combined with other items -- checkout or empty your cart first",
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

    if any(item.plan is not None for item in existing_items):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Remove the subscription from your cart before adding a course or classroom",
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
    await db.delete(item)
    await db.commit()


async def _checkout_plan_item(db: AsyncSession, user: User, item: CartItem) -> CartCheckoutResponse:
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
    await db.delete(item)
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


@router.post("/cart/checkout", response_model=CartCheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout_cart(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> CartCheckoutResponse:
    items = await _load_cart_items(db, user.id)
    if not items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")

    if items[0].plan is not None:
        return await _checkout_plan_item(db, user, items[0])

    validated: list[tuple[CartItem, Course | Classroom]] = []
    currency: str | None = None
    for item in items:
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
        free = target.price == 0
        order = Order(
            user_id=user.id,
            course_id=target.id if is_course else None,
            classroom_id=target.id if not is_course else None,
            amount=target.price,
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
        else:
            paid_total += target.price

    for item, _target in validated:
        await db.delete(item)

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
    razorpay_order = create_razorpay_order(amount_paise, currency, receipt=str(checkout.id))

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
