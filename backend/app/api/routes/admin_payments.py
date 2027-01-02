import csv
import io
from datetime import date, datetime, time, timedelta, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import case, String, cast, delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.pagination import count_rows
from app.database import get_db
from app.models.course import Course
from app.models.enrollment import Enrollment, EnrollmentSource
from app.models.manual_payment import ManualPayment
from app.models.learning_path import LearningPath
from app.models.order import Order, OrderStatus, PaymentMethod
from app.models.razorpay_payment import RazorpayPayment
from app.models.classroom import Classroom
from app.models.mock_test import MockTestPack
from app.models.user import Role, User
from app.schemas.manual_payment import ManualPaymentCreate
from app.schemas.order import (
    AdminOrderListResponse,
    AdminOrderRead,
    OrderByClassroom,
    OrderByCourse,
    OrderByLearningPath,
    OrderByMonth,
    OrderRead,
    OrderSummary,
    UndoOrderResult,
)
from app.services.enrollment import enroll_user
from app.services.path_purchase import undo_order

router = APIRouter(prefix="/api/admin", tags=["admin-payments"])


ORDER_SORT_COLUMNS = {"date": Order.created_at, "amount": Order.amount}
EXPORT_ROW_LIMIT = 50_000


def _item_title_expr():
    return func.coalesce(
        Course.title,
        Classroom.title,
        LearningPath.title + " career path",
        MockTestPack.exam_code + " mock tests",
        case((Order.premium_days.is_not(None), "Premium pass"), else_=None),
    )


def _orders_query(
    order_status: OrderStatus | None,
    course_id: UUID | None,
    classroom_id: UUID | None,
    q: str | None,
    date_from: date | None,
    date_to: date | None,
    ids: list[UUID] | None = None,
):
    """Orders joined to their buyer and purchased item, with the admin
    table's filters applied. Selects (Order, User, item title)."""
    query = (
        select(Order, User, _item_title_expr().label("item_title"))
        .join(User, User.id == Order.user_id)
        .outerjoin(Course, Course.id == Order.course_id)
        .outerjoin(Classroom, Classroom.id == Order.classroom_id)
        .outerjoin(MockTestPack, MockTestPack.id == Order.mock_test_pack_id)
        .outerjoin(LearningPath, LearningPath.id == Order.learning_path_id)
    )
    if order_status is not None:
        query = query.where(Order.status == order_status)
    if course_id is not None:
        query = query.where(Order.course_id == course_id)
    if classroom_id is not None:
        query = query.where(Order.classroom_id == classroom_id)
    if date_from is not None:
        query = query.where(Order.created_at >= datetime.combine(date_from, time.min, tzinfo=timezone.utc))
    if date_to is not None and date_to < date.max:
        # Inclusive of the whole "to" day. (date.max itself means "no upper
        # bound" -- adding a day to it would overflow into a 500.)
        query = query.where(
            Order.created_at < datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=timezone.utc)
        )
    if ids:
        query = query.where(Order.id.in_(ids))
    if q:
        term = contains_pattern(q.strip())
        query = query.where(
            User.name.ilike(term, escape=LIKE_ESCAPE)
            | User.email.ilike(term, escape=LIKE_ESCAPE)
            | cast(Order.id, String).ilike(term, escape=LIKE_ESCAPE)
            | Course.title.ilike(term, escape=LIKE_ESCAPE)
            | Classroom.title.ilike(term, escape=LIKE_ESCAPE)
            | LearningPath.title.ilike(term, escape=LIKE_ESCAPE)
        )
    return query


def _to_admin_order(order: Order, user: User, item_title: str | None) -> AdminOrderRead:
    return AdminOrderRead(
        **OrderRead.model_validate(order).model_dump(),
        user_name=user.name,
        user_email=user.email,
        item_title=item_title,
        note=order.note,
    )


@router.get("/orders", response_model=AdminOrderListResponse)
async def list_orders(
    order_status: OrderStatus | None = Query(default=None, alias="status"),
    course_id: UUID | None = Query(default=None),
    classroom_id: UUID | None = Query(default=None),
    q: str | None = Query(default=None, description="Search buyer name/email, order ID, or item title"),
    date_from: date | None = Query(default=None, description="Created on/after this day (UTC)"),
    date_to: date | None = Query(default=None, description="Created on/before this day (UTC)"),
    needs_check: bool = Query(default=False, description="Only orders with a note for the admin"),
    sort: Literal["date", "amount"] = Query(default="date"),
    direction: Literal["asc", "desc"] = Query(default="desc", alias="dir"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminOrderListResponse:
    query = _orders_query(order_status, course_id, classroom_id, q, date_from, date_to)
    if needs_check:
        query = query.where(Order.note.is_not(None))
    total = await count_rows(db, query)

    column = ORDER_SORT_COLUMNS[sort]
    ordering = column.asc() if direction == "asc" else column.desc()
    rows = (
        await db.execute(
            query.order_by(ordering, Order.id).offset((page - 1) * page_size).limit(page_size)
        )
    ).all()
    return AdminOrderListResponse(
        items=[_to_admin_order(order, user, title) for order, user, title in rows],
        total=total,
        needs_check=await db.scalar(select(func.count(Order.id)).where(Order.note.is_not(None))) or 0,
        page=page,
        page_size=page_size,
    )


@router.get("/orders/export.csv")
async def export_orders_csv(
    order_status: OrderStatus | None = Query(default=None, alias="status"),
    course_id: UUID | None = Query(default=None),
    classroom_id: UUID | None = Query(default=None),
    q: str | None = Query(default=None),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    ids: list[UUID] | None = Query(default=None, description="Only these orders (\"Export selected\")"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Same filters as the admin orders table, every matching row (or just
    the selected `ids`), newest first."""
    query = _orders_query(order_status, course_id, classroom_id, q, date_from, date_to, ids)
    rows = (await db.execute(query.order_by(Order.created_at.desc()).limit(EXPORT_ROW_LIMIT))).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["Order ID", "Customer", "Email", "Item", "Amount", "Currency", "Status", "Method",
         "Created at (UTC)", "Paid at (UTC)"]
    )
    for order, user, item_title in rows:
        writer.writerow(
            [
                str(order.id),
                csv_cell(user.name),
                csv_cell(user.email),
                csv_cell(item_title),
                str(order.amount),
                order.currency,
                order.status.value,
                order.payment_method.value,
                order.created_at.strftime("%Y-%m-%d %H:%M"),
                order.paid_at.strftime("%Y-%m-%d %H:%M") if order.paid_at else "",
            ]
        )
    return Response(
        content="\ufeff" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="orders.csv"'},
    )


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


@router.post("/orders/{order_id}/undo", response_model=UndoOrderResult)
async def undo_purchase(
    order_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> UndoOrderResult:
    """Undoes a course or career path purchase after the money was refunded in
    Razorpay (no money moves here): see services/path_purchase.undo_order."""
    order = await db.get(Order, order_id)
    if order is None or (order.learning_path_id is None and order.course_id is None):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course or career path order not found")
    if order.status != OrderStatus.PAID:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only a paid order can be undone")
    return UndoOrderResult(**await undo_order(db, order))


@router.delete("/orders/{order_id}/note", status_code=status.HTTP_204_NO_CONTENT)
async def clear_order_note(
    order_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """The admin dealt with what the note says."""
    await db.execute(update(Order).where(Order.id == order_id).values(note=None))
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

    by_path_rows = (
        await db.execute(
            select(Order.learning_path_id, LearningPath.title, func.sum(Order.amount), func.count(Order.id))
            .join(LearningPath, LearningPath.id == Order.learning_path_id)
            .where(paid)
            .group_by(Order.learning_path_id, LearningPath.title)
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
        by_learning_path=[
            OrderByLearningPath(
                learning_path_id=row[0], learning_path_title=row[1], total_revenue=row[2], order_count=row[3]
            )
            for row in by_path_rows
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
