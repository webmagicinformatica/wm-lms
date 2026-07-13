from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.course import Course
from app.models.enrollment import Enrollment, EnrollmentSource
from app.models.manual_payment import ManualPayment
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.razorpay_payment import RazorpayPayment
from app.models.classroom import Classroom
from app.models.user import Role, User
from app.schemas.manual_payment import ManualPaymentCreate
from app.schemas.order import OrderByCourse, OrderByMonth, OrderByClassroom, OrderRead, OrderSummary
from app.services.enrollment import enroll_user

router = APIRouter(prefix="/api/admin", tags=["admin-payments"])


@router.get("/orders", response_model=list[OrderRead])
async def list_orders(
    order_status: OrderStatus | None = Query(default=None, alias="status"),
    course_id: UUID | None = Query(default=None),
    classroom_id: UUID | None = Query(default=None),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[Order]:
    query = select(Order).order_by(Order.created_at.desc())
    if order_status is not None:
        query = query.where(Order.status == order_status)
    if course_id is not None:
        query = query.where(Order.course_id == course_id)
    if classroom_id is not None:
        query = query.where(Order.classroom_id == classroom_id)
    return list(await db.scalars(query))


@router.delete("/orders/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_order(
    order_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    order = await db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    # Enrollments granted by this order are kept (a student's access shouldn't
    # vanish because an admin is tidying up the order ledger) but unlinked.
    await db.execute(update(Enrollment).where(Enrollment.order_id == order_id).values(order_id=None))
    await db.execute(delete(ManualPayment).where(ManualPayment.order_id == order_id))
    await db.execute(delete(RazorpayPayment).where(RazorpayPayment.order_id == order_id))
    await db.delete(order)
    await db.commit()


@router.get("/orders/summary", response_model=OrderSummary)
async def orders_summary(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> OrderSummary:
    paid = Order.status == OrderStatus.PAID

    totals = (
        await db.execute(
            select(func.coalesce(func.sum(Order.amount), 0), func.count(Order.id)).where(paid)
        )
    ).one()
    total_revenue, total_orders = totals

    by_course_rows = (
        await db.execute(
            select(
                Order.course_id,
                Course.title,
                func.sum(Order.amount),
                func.count(Order.id),
            )
            .join(Course, Course.id == Order.course_id)
            .where(paid)
            .group_by(Order.course_id, Course.title)
            .order_by(func.sum(Order.amount).desc())
        )
    ).all()

    by_classroom_rows = (
        await db.execute(
            select(
                Order.classroom_id,
                Classroom.title,
                func.sum(Order.amount),
                func.count(Order.id),
            )
            .join(Classroom, Classroom.id == Order.classroom_id)
            .where(paid)
            .group_by(Order.classroom_id, Classroom.title)
            .order_by(func.sum(Order.amount).desc())
        )
    ).all()

    month_expr = func.to_char(Order.paid_at, "YYYY-MM").label("month")
    by_month_rows = (
        await db.execute(
            select(month_expr, func.sum(Order.amount), func.count(Order.id))
            .where(paid)
            .group_by(month_expr)
            .order_by(month_expr)
        )
    ).all()

    return OrderSummary(
        total_revenue=total_revenue,
        total_orders=total_orders,
        by_course=[
            OrderByCourse(course_id=row[0], course_title=row[1], total_revenue=row[2], order_count=row[3])
            for row in by_course_rows
        ],
        by_classroom=[
            OrderByClassroom(classroom_id=row[0], classroom_title=row[1], total_revenue=row[2], order_count=row[3])
            for row in by_classroom_rows
        ],
        by_month=[
            OrderByMonth(month=row[0], total_revenue=row[1], order_count=row[2])
            for row in by_month_rows
        ],
    )


@router.post(
    "/manual-payments", response_model=OrderRead, status_code=status.HTTP_201_CREATED
)
async def create_manual_payment(
    payload: ManualPaymentCreate,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Order:
    course = await db.get(Course, payload.course_id)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    if payload.user_id is not None:
        target_user_id = payload.user_id
    else:
        target_user = await db.scalar(select(User).where(User.email == payload.email))
        if target_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        target_user_id = target_user.id

    order = Order(
        user_id=target_user_id,
        course_id=course.id,
        amount=payload.amount,
        currency=course.currency,
        status=OrderStatus.PAID,
        payment_method=PaymentMethod.MANUAL,
        paid_at=datetime.now(timezone.utc),
    )
    db.add(order)
    await db.flush()

    db.add(
        ManualPayment(
            order_id=order.id,
            recorded_by_admin_id=admin.id,
            method=payload.method,
            reference_note=payload.reference_note,
            amount=payload.amount,
        )
    )
    await db.commit()
    await db.refresh(order)

    await enroll_user(db, target_user_id, course.id, EnrollmentSource.MANUAL, order_id=order.id)

    return order
