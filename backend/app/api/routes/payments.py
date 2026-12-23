from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import require_role
from app.database import get_db
from app.services.site_features import ensure_enrolment_open
from app.models.batch import BatchStatus
from app.models.cart_checkout import CartCheckout
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.core.access import owned_enrollment_clauses
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.classroom import Classroom, ClassroomBatch, ClassroomStatus
from app.models.razorpay_payment import RazorpayPayment, RazorpayPaymentStatus
from app.models.user import Role, User
from app.schemas.order import OrderCreate, OrderCreateResponse, OrderVerifyRequest
from app.services.cart import fulfill_cart_checkout
from app.services.enrollment import (
    CLASSROOM_ITEMS_OPTION,
    enroll_user,
    enroll_user_in_classroom,
    fulfill_order,
    send_purchase_confirmation,
)
from app.services.razorpay_client import (
    create_order_async as create_razorpay_order,
    verify_payment_signature,
    verify_webhook_signature,
)
from app.services.site_features import ensure_enabled, get_site_features

router = APIRouter(prefix="/api", tags=["payments"])


async def _create_course_order(
    payload: OrderCreate, user: User, db: AsyncSession
) -> OrderCreateResponse:
    await ensure_enrolment_open(db, user)  # P6-22
    course = await db.get(Course, payload.course_id)
    if course is None or course.status != CourseStatus.PUBLISHED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    # A PREMIUM enrollment (started on Premium) doesn't own the course, so it can still be bought.
    existing = await db.scalar(
        select(Enrollment).where(
            Enrollment.user_id == user.id,
            Enrollment.course_id == course.id,
            *owned_enrollment_clauses(),
        )
    )
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already enrolled")

    # "All courses free" (Admin > Site features) enrolls without payment but
    # leaves the stored price alone, so switching it off restores pricing.
    free_mode = (await get_site_features(db)).all_courses_free
    if course.price == 0 or free_mode:
        order = Order(
            user_id=user.id,
            course_id=course.id,
            amount=0,
            currency=course.currency,
            status=OrderStatus.PAID,
            payment_method=PaymentMethod.FREE,
            paid_at=datetime.now(timezone.utc),
        )
        db.add(order)
        await db.commit()
        await db.refresh(order)
        await enroll_user(db, user.id, course.id, EnrollmentSource.FREE, order_id=order.id)
        await send_purchase_confirmation(db, order)
        return OrderCreateResponse(
            status="free", order_id=order.id, amount=order.amount, currency=order.currency
        )

    order = Order(
        user_id=user.id,
        course_id=course.id,
        amount=course.price,
        currency=course.currency,
        status=OrderStatus.CREATED,
        payment_method=PaymentMethod.RAZORPAY,
    )
    db.add(order)
    await db.flush()

    amount_paise = int(course.price * 100)
    razorpay_order = await create_razorpay_order(amount_paise, course.currency, receipt=str(order.id))

    razorpay_payment = RazorpayPayment(
        order_id=order.id,
        razorpay_order_id=razorpay_order["id"],
        status=RazorpayPaymentStatus.CREATED,
        raw_payload=razorpay_order,
    )
    db.add(razorpay_payment)
    await db.commit()

    settings = get_settings()
    return OrderCreateResponse(
        status="pending",
        order_id=order.id,
        amount=order.amount,
        currency=order.currency,
        razorpay_order_id=razorpay_order["id"],
        razorpay_key_id=settings.razorpay_key_id,
    )


async def _create_classroom_order(
    payload: OrderCreate, user: User, db: AsyncSession
) -> OrderCreateResponse:
    ensure_enabled(await get_site_features(db), "live_training", user)
    classroom = await db.get(Classroom, payload.classroom_id, options=(CLASSROOM_ITEMS_OPTION,))
    if classroom is None or classroom.status != ClassroomStatus.PUBLISHED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")

    if payload.classroom_batch_id is not None:
        classroom_batch = await db.get(ClassroomBatch, payload.classroom_batch_id)
        if (
            classroom_batch is None
            or classroom_batch.classroom_id != classroom.id
            or classroom_batch.status != BatchStatus.SCHEDULED
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or unavailable batch"
            )

    if classroom.price == 0:
        order = Order(
            user_id=user.id,
            classroom_id=classroom.id,
            amount=classroom.price,
            currency=classroom.currency,
            status=OrderStatus.PAID,
            payment_method=PaymentMethod.FREE,
            classroom_batch_id=payload.classroom_batch_id,
            paid_at=datetime.now(timezone.utc),
        )
        db.add(order)
        await db.commit()
        await db.refresh(order)
        await enroll_user_in_classroom(
            db,
            user.id,
            classroom,
            EnrollmentSource.FREE,
            order_id=order.id,
            classroom_batch_id=order.classroom_batch_id,
        )
        await send_purchase_confirmation(db, order)
        return OrderCreateResponse(
            status="free", order_id=order.id, amount=order.amount, currency=order.currency
        )

    order = Order(
        user_id=user.id,
        classroom_id=classroom.id,
        amount=classroom.price,
        currency=classroom.currency,
        status=OrderStatus.CREATED,
        payment_method=PaymentMethod.RAZORPAY,
        classroom_batch_id=payload.classroom_batch_id,
    )
    db.add(order)
    await db.flush()

    amount_paise = int(classroom.price * 100)
    razorpay_order = await create_razorpay_order(amount_paise, classroom.currency, receipt=str(order.id))

    razorpay_payment = RazorpayPayment(
        order_id=order.id,
        razorpay_order_id=razorpay_order["id"],
        status=RazorpayPaymentStatus.CREATED,
        raw_payload=razorpay_order,
    )
    db.add(razorpay_payment)
    await db.commit()

    settings = get_settings()
    return OrderCreateResponse(
        status="pending",
        order_id=order.id,
        amount=order.amount,
        currency=order.currency,
        razorpay_order_id=razorpay_order["id"],
        razorpay_key_id=settings.razorpay_key_id,
    )


@router.post("/orders", response_model=OrderCreateResponse, status_code=status.HTTP_201_CREATED)
async def create_order(
    payload: OrderCreate,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> OrderCreateResponse:
    if payload.classroom_id is not None:
        return await _create_classroom_order(payload, user, db)
    return await _create_course_order(payload, user, db)


@router.post("/orders/{order_id}/verify", response_model=OrderCreateResponse)
async def verify_order(
    order_id: UUID,
    payload: OrderVerifyRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> OrderCreateResponse:
    order = await db.get(Order, order_id)
    if order is None or order.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    razorpay_payment = await db.scalar(
        select(RazorpayPayment).where(RazorpayPayment.order_id == order.id)
    )
    if razorpay_payment is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Not a Razorpay order")

    if order.status == OrderStatus.PAID:
        # Already verified (a retry, or the webhook got there first): don't fulfil twice.
        return OrderCreateResponse(status="paid", order_id=order.id, amount=order.amount, currency=order.currency)

    # The signature must be for THIS order's Razorpay order: a valid signature from another payment
    # (say a ₹199 pack) must not mark a different order paid.
    if payload.razorpay_order_id != razorpay_payment.razorpay_order_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment doesn't match this order")

    is_valid = verify_payment_signature(
        payload.razorpay_order_id, payload.razorpay_payment_id, payload.razorpay_signature
    )

    if not is_valid:
        order.status = OrderStatus.FAILED
        razorpay_payment.status = RazorpayPaymentStatus.FAILED
        await db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Signature verification failed")

    order.status = OrderStatus.PAID
    order.paid_at = datetime.now(timezone.utc)
    razorpay_payment.razorpay_payment_id = payload.razorpay_payment_id
    razorpay_payment.razorpay_signature = payload.razorpay_signature
    razorpay_payment.status = RazorpayPaymentStatus.CAPTURED
    await db.commit()

    await fulfill_order(db, order)

    return OrderCreateResponse(
        status="paid", order_id=order.id, amount=order.amount, currency=order.currency
    )


@router.post("/payments/webhook", status_code=status.HTTP_200_OK)
async def razorpay_webhook(request: Request, db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")

    if not verify_webhook_signature(body.decode("utf-8"), signature):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid signature")

    payload = await request.json()
    event = payload.get("event")
    entity = payload.get("payload", {}).get("payment", {}).get("entity", {})
    razorpay_order_id = entity.get("order_id")

    if not razorpay_order_id:
        return {"status": "ignored"}

    razorpay_payment = await db.scalar(
        select(RazorpayPayment).where(RazorpayPayment.razorpay_order_id == razorpay_order_id)
    )
    if razorpay_payment is None:
        return {"status": "ignored"}

    if razorpay_payment.cart_checkout_id is not None:
        checkout = await db.get(CartCheckout, razorpay_payment.cart_checkout_id)
        if event == "payment.captured" and checkout.status != OrderStatus.PAID:
            razorpay_payment.status = RazorpayPaymentStatus.CAPTURED
            razorpay_payment.razorpay_payment_id = entity.get("id")
            razorpay_payment.raw_payload = payload
            await db.commit()
            await fulfill_cart_checkout(db, checkout)
        elif event == "payment.failed" and checkout.status == OrderStatus.CREATED:
            checkout.status = OrderStatus.FAILED
            razorpay_payment.status = RazorpayPaymentStatus.FAILED
            razorpay_payment.raw_payload = payload
            await db.commit()
        return {"status": "ok"}

    order = await db.get(Order, razorpay_payment.order_id)

    if event == "payment.captured" and order.status != OrderStatus.PAID:
        order.status = OrderStatus.PAID
        order.paid_at = datetime.now(timezone.utc)
        razorpay_payment.status = RazorpayPaymentStatus.CAPTURED
        razorpay_payment.razorpay_payment_id = entity.get("id")
        razorpay_payment.raw_payload = payload
        await db.commit()
        await fulfill_order(db, order)
    elif event == "payment.failed" and order.status == OrderStatus.CREATED:
        order.status = OrderStatus.FAILED
        razorpay_payment.status = RazorpayPaymentStatus.FAILED
        razorpay_payment.raw_payload = payload
        await db.commit()

    return {"status": "ok"}
