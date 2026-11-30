import csv
import io
import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.access import not_expired_clause
from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.security import hash_password
from app.database import get_db
from app.models.cart_item import CartItem
from app.models.certificate import Certificate, CertificateStatus
from app.models.course import Course, Section, SectionLesson, SectionQuiz
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathStatus
from app.models.lesson_progress import LessonProgress
from app.models.order import Order, OrderStatus
from app.models.quiz_attempt import QuizAttempt
from app.models.student_profile import StudentProfile
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionStatus
from app.models.user import Role, User
from app.schemas.admin_user import (
    AdminCandidateProfileDetail,
    AdminCartItemDetail,
    AdminCertificateDetail,
    AdminEnrollmentDetail,
    AdminLearningPathProgress,
    AdminOrderDetail,
    AdminPasswordReset,
    AdminQuizAttemptDetail,
    AdminStudentProfileSummary,
    AdminSubscriptionDetail,
    AdminSubscriptionSummary,
    AdminUserBulkRoleResult,
    AdminUserBulkRoleUpdate,
    AdminUserCreate,
    AdminUserDetail,
    AdminUserListResponse,
    AdminUserListSummary,
    AdminUserRead,
)
from app.services.mailer import trigger_email
from app.services.premium import has_premium, is_premium_clause, premium_pass_holder_ids, premium_user_ids

router = APIRouter(prefix="/api/admin", tags=["admin-users"])

logger = logging.getLogger("admin.users")


async def _lesson_totals_by_course(db: AsyncSession, course_ids: list[UUID]) -> dict[UUID, int]:
    """Total (not per-user) lesson count for each course, via the
    Section -> SectionLesson join -- avoids loading Course.sections.lesson_links
    (see known missing-eager-load crash pattern) for a plain count."""
    if not course_ids:
        return {}
    rows = await db.execute(
        select(Section.course_id, func.count(func.distinct(SectionLesson.lesson_id)))
        .join(SectionLesson, SectionLesson.section_id == Section.id)
        .where(Section.course_id.in_(course_ids))
        .group_by(Section.course_id)
    )
    return dict(rows.all())


async def _completed_lessons_by_course(
    db: AsyncSession, user_id: UUID, course_ids: list[UUID]
) -> dict[UUID, int]:
    if not course_ids:
        return {}
    rows = await db.execute(
        select(Section.course_id, func.count(func.distinct(LessonProgress.lesson_id)))
        .select_from(LessonProgress)
        .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(LessonProgress.user_id == user_id, Section.course_id.in_(course_ids))
        .group_by(Section.course_id)
    )
    return dict(rows.all())


# Users with no lesson/lab/quiz activity in this window count as "inactive"
# for the admin list's status filter (last_active_at is bumped at most hourly).
ACTIVE_WINDOW = timedelta(days=30)
EXPORT_ROW_LIMIT = 50_000
# Ids per IN (...) in _build_user_reads: asyncpg caps a statement at 32767
# bind parameters, and the full export can pass EXPORT_ROW_LIMIT users.
READ_CHUNK_SIZE = 5_000
# "Export selected" ids travel in the query string; matches the UI's cap.
EXPORT_SELECTED_LIMIT = 500

UserPlanFilter = Literal["TRIAL", "STANDARD", "PREMIUM", "NONE"]
UserStatusFilter = Literal["active", "inactive", "banned"]
UserSortKey = Literal["name", "email", "role", "created_at", "last_active_at"]


def _active_plan_user_ids(plan: SubscriptionPlan | None = None):
    """Any live subscription (plan=None, for the NONE filter) or an old
    TRIAL/STANDARD plan. Premium uses services/premium.premium_pass_holder_ids."""
    query = select(Subscription.user_id).where(
        Subscription.status == SubscriptionStatus.ACTIVE,
        not_expired_clause(),
    )
    if plan is not None:
        query = query.where(Subscription.plan == plan)
    return query


def _filter_users(
    query,
    role: Role | None,
    q: str | None,
    plan: str | None = None,
    user_status: str | None = None,
    ids: list[UUID] | None = None,
):
    if role is not None:
        query = query.where(User.role == role)
    if q:
        query = query.where(
            User.name.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | User.email.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
            | User.phone_number.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
        )
    if plan == "NONE":
        query = query.where(User.id.not_in(_active_plan_user_ids()))
    elif plan == "PREMIUM":
        # The one pass rule (services/premium.py), not a second copy of it.
        query = query.where(User.id.in_(premium_pass_holder_ids()))
    elif plan:
        query = query.where(User.id.in_(_active_plan_user_ids(SubscriptionPlan(plan))))
    if user_status == "banned":
        query = query.where(User.community_banned.is_(True))
    elif user_status in ("active", "inactive"):
        cutoff = datetime.now(timezone.utc) - ACTIVE_WINDOW
        recent = User.last_active_at >= cutoff
        query = query.where(recent if user_status == "active" else (User.last_active_at.is_(None) | ~recent))
    if ids:
        query = query.where(User.id.in_(ids))
    return query


def _order_users(query, sort: str, order: str):
    column = {
        "name": func.lower(User.name),
        "email": func.lower(User.email),
        "role": User.role,
        "created_at": User.created_at,
        "last_active_at": User.last_active_at,
    }[sort]
    ordered = column.asc() if order == "asc" else column.desc()
    # Never-active users sort last either way; id keeps paging stable on ties.
    return query.order_by(ordered.nulls_last(), User.id)


async def _build_user_reads(db: AsyncSession, users: list[User]) -> list[AdminUserRead]:
    """Per-row aggregates (enrollments, certificates, paid orders, live
    subscription, profile) for a page of users, in a fixed number of queries."""
    if not users:
        return []
    if len(users) > READ_CHUNK_SIZE:
        results: list[AdminUserRead] = []
        for start in range(0, len(users), READ_CHUNK_SIZE):
            results.extend(await _build_user_reads(db, users[start : start + READ_CHUNK_SIZE]))
        return results
    user_ids = [user.id for user in users]

    enrollment_rows = await db.execute(
        select(Enrollment.user_id, func.count(Enrollment.id))
        .where(Enrollment.user_id.in_(user_ids), Enrollment.status == EnrollmentStatus.ACTIVE)
        .group_by(Enrollment.user_id)
    )
    enrollment_counts = dict(enrollment_rows.all())

    certificate_rows = await db.execute(
        select(Certificate.user_id, func.count(Certificate.id))
        .where(Certificate.user_id.in_(user_ids), Certificate.status == CertificateStatus.ISSUED)
        .group_by(Certificate.user_id)
    )
    certificate_counts = dict(certificate_rows.all())

    order_rows = await db.execute(
        select(Order.user_id, func.count(Order.id), func.coalesce(func.sum(Order.amount), 0))
        .where(Order.user_id.in_(user_ids), Order.status == OrderStatus.PAID)
        .group_by(Order.user_id)
    )
    orders_by_user: dict[UUID, tuple[int, Decimal]] = {
        row[0]: (row[1], row[2]) for row in order_rows.all()
    }

    live_subscriptions = await db.scalars(
        select(Subscription).where(
            Subscription.user_id.in_(user_ids),
            Subscription.status.in_((SubscriptionStatus.CREATED, SubscriptionStatus.ACTIVE)),
            not_expired_clause(),
        )
    )
    subscription_by_user: dict[UUID, Subscription] = {sub.user_id: sub for sub in live_subscriptions}
    premium_ids = await premium_user_ids(db, user_ids)

    profiles = await db.scalars(select(StudentProfile).where(StudentProfile.user_id.in_(user_ids)))
    profile_by_user = {profile.user_id: profile for profile in profiles}

    reads: list[AdminUserRead] = []
    for user in users:
        subscription = subscription_by_user.get(user.id)
        profile = profile_by_user.get(user.id)
        orders_count, total_spent = orders_by_user.get(user.id, (0, Decimal("0")))
        reads.append(
            AdminUserRead(
                id=user.id,
                name=user.name,
                email=user.email,
                phone_number=user.phone_number,
                role=user.role,
                auth_provider="google" if user.google_sub else "password",
                created_at=user.created_at,
                enrollments_count=enrollment_counts.get(user.id, 0),
                certificates_count=certificate_counts.get(user.id, 0),
                orders_count=orders_count,
                total_spent=total_spent,
                is_premium=user.id in premium_ids,
                active_subscription=(
                    AdminSubscriptionSummary(
                        plan=subscription.plan.value,
                        status=subscription.status.value,
                        source=subscription.source.value,
                        current_period_end=subscription.current_period_end,
                    )
                    if subscription
                    else None
                ),
                student_profile=(
                    AdminStudentProfileSummary(
                        headline=profile.headline,
                        resume_url=profile.resume_url,
                        linkedin_url=profile.linkedin_url,
                        portfolio_url=profile.portfolio_url,
                    )
                    if profile
                    else None
                ),
                community_banned=bool(user.community_banned),
                last_active_at=user.last_active_at,
            )
        )
    return reads


@router.get("/users", response_model=AdminUserListResponse)
async def list_users(
    q: str | None = Query(default=None, description="Search by name, email, or phone number"),
    role: Role | None = Query(default=None, description="Filter by role"),
    plan: UserPlanFilter | None = Query(default=None, description="Active subscription plan, or NONE"),
    user_status: UserStatusFilter | None = Query(
        default=None, alias="status", description="active / inactive (last 30 days) or community-banned"
    ),
    sort: UserSortKey = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminUserListResponse:
    def filtered(query):
        return _filter_users(query, role, q, plan, user_status)

    # Summary stats (total/premium/google/revenue) reflect the whole filtered
    # set, not just the current page -- computed as SQL aggregates so they
    # stay cheap regardless of how many users match.
    total = await db.scalar(filtered(select(func.count(User.id)))) or 0

    google_count = (
        await db.scalar(filtered(select(func.count(User.id)).where(User.google_sub.is_not(None))))
        or 0
    )

    premium_count = await db.scalar(filtered(select(func.count(User.id)).where(is_premium_clause()))) or 0

    total_revenue = (
        await db.scalar(
            filtered(
                select(func.coalesce(func.sum(Order.amount), 0))
                .select_from(User)
                .join(Order, Order.user_id == User.id)
                .where(Order.status == OrderStatus.PAID)
            )
        )
        or Decimal("0")
    )

    summary = AdminUserListSummary(
        total_users=total,
        premium_count=premium_count,
        google_count=google_count,
        total_revenue=total_revenue,
    )

    page_query = (
        _order_users(filtered(select(User)), sort, order)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    users = list(await db.scalars(page_query))
    results = await _build_user_reads(db, users)
    return AdminUserListResponse(items=results, total=total, page=page, page_size=page_size, summary=summary)


@router.get("/users/export.csv")
async def export_users_csv(
    q: str | None = Query(default=None),
    role: Role | None = Query(default=None),
    plan: UserPlanFilter | None = Query(default=None),
    user_status: UserStatusFilter | None = Query(default=None, alias="status"),
    ids: list[UUID] | None = Query(default=None, description="Only these users (export selected)"),
    sort: UserSortKey = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Same filters and sort as the admin user list, every matching row (or
    just `ids`), as a CSV. Declared before /users/{user_id} so "export.csv"
    is never parsed as a user id."""
    if ids and len(ids) > EXPORT_SELECTED_LIMIT:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Export at most {EXPORT_SELECTED_LIMIT} selected users at a time.",
        )
    users = list(
        await db.scalars(
            _order_users(_filter_users(select(User), role, q, plan, user_status, ids), sort, order).limit(
                EXPORT_ROW_LIMIT
            )
        )
    )
    rows = await _build_user_reads(db, users)

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Name",
            "Email",
            "Phone",
            "Role",
            "Sign-in",
            "Plan",
            "Subscription status",
            "Premium",
            "Active enrollments",
            "Certificates",
            "Paid orders",
            "Total spent",
            "Community banned",
            "Joined (UTC)",
            "Last active (UTC)",
        ]
    )
    for row in rows:
        sub = row.active_subscription
        writer.writerow(
            [
                csv_cell(row.name),
                csv_cell(row.email),
                csv_cell(row.phone_number),
                row.role.value,
                row.auth_provider,
                sub.plan if sub else "",
                sub.status if sub else "",
                "yes" if row.is_premium else "no",
                row.enrollments_count,
                row.certificates_count,
                row.orders_count,
                row.total_spent,
                "yes" if row.community_banned else "no",
                row.created_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M"),
                row.last_active_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M")
                if row.last_active_at
                else "",
            ]
        )
    return Response(
        content="\ufeff" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="users.csv"'},
    )


@router.post("/users/bulk-role", response_model=AdminUserBulkRoleResult)
async def bulk_update_user_role(
    payload: AdminUserBulkRoleUpdate,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminUserBulkRoleResult:
    """Sets one role on many users -- also the single-user role change (the
    drawer and full page send a one-id list), so this is the only role-write
    path. The acting admin is always skipped so nobody can demote themselves
    out of the admin console, via bulk or otherwise.

    There is no audit table, `updated_at` column or token version on users:
    role checks re-read `users.role` from the DB on every request
    (deps.get_current_user) and on token refresh, so a demotion takes effect
    on the backend immediately. The change is logged for the record."""
    requested = set(payload.user_ids)
    target_ids = requested - {admin.id}
    updated = 0
    if target_ids:
        result = await db.execute(
            update(User)
            .where(User.id.in_(target_ids), User.role != payload.role)
            .values(role=payload.role)
            .returning(User.id)
        )
        changed_ids = list(result.scalars())
        updated = len(changed_ids)
        await db.commit()
        if changed_ids:
            logger.info(
                "admin %s set role %s on %d user(s): %s",
                admin.id,
                payload.role.value,
                updated,
                ", ".join(str(user_id) for user_id in changed_ids),
            )
    return AdminUserBulkRoleResult(updated=updated, skipped_self=admin.id in requested)


@router.get("/users/{user_id}", response_model=AdminUserDetail)
async def get_user_detail(
    user_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminUserDetail:
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # --- Enrollments + per-course lesson progress ---
    enrollments = list(
        await db.scalars(
            select(Enrollment)
            .options(selectinload(Enrollment.course))
            .where(Enrollment.user_id == user_id)
            .order_by(Enrollment.enrolled_at.desc())
        )
    )
    enrolled_course_ids = [e.course_id for e in enrollments]
    total_lessons_by_course = await _lesson_totals_by_course(db, enrolled_course_ids)
    completed_by_course = await _completed_lessons_by_course(db, user_id, enrolled_course_ids)

    enrollment_details = []
    for e in enrollments:
        total = total_lessons_by_course.get(e.course_id, 0)
        completed = completed_by_course.get(e.course_id, 0)
        enrollment_details.append(
            AdminEnrollmentDetail(
                id=e.id,
                course_id=e.course_id,
                course_title=e.course.title,
                source=e.source.value,
                status=e.status.value,
                enrolled_at=e.enrolled_at,
                completed_lessons=completed,
                total_lessons=total,
                percent=round(completed / total * 100, 1) if total else 0.0,
            )
        )

    # --- Quiz attempts ---
    attempts = list(
        await db.scalars(
            select(QuizAttempt)
            .options(selectinload(QuizAttempt.quiz), selectinload(QuizAttempt.course))
            .where(QuizAttempt.user_id == user_id)
            .order_by(QuizAttempt.created_at.desc())
        )
    )
    # Fallback course lookup for attempts with no course_id, via whichever
    # section the quiz happens to be attached to (a quiz can appear in
    # multiple sections/courses -- this just picks one for display).
    quiz_ids_needing_course = [a.quiz_id for a in attempts if a.course_id is None]
    quiz_course_fallback: dict[UUID, tuple[UUID, str]] = {}
    if quiz_ids_needing_course:
        rows = await db.execute(
            select(SectionQuiz.quiz_id, Course.id, Course.title)
            .join(Section, Section.id == SectionQuiz.section_id)
            .join(Course, Course.id == Section.course_id)
            .where(SectionQuiz.quiz_id.in_(quiz_ids_needing_course))
        )
        for quiz_id, course_id, course_title in rows.all():
            quiz_course_fallback.setdefault(quiz_id, (course_id, course_title))

    quiz_attempt_details = []
    for a in attempts:
        if a.course_id is not None:
            course_id, course_title = a.course_id, (a.course.title if a.course else None)
        else:
            fallback = quiz_course_fallback.get(a.quiz_id)
            course_id, course_title = fallback if fallback else (None, None)
        quiz_attempt_details.append(
            AdminQuizAttemptDetail(
                id=a.id,
                quiz_id=a.quiz_id,
                quiz_title=a.quiz.title,
                course_id=course_id,
                course_title=course_title,
                score=a.score,
                total=a.total,
                passed=a.passed,
                is_practice=a.is_practice,
                created_at=a.created_at,
            )
        )

    # --- Learning path progress (paths that include at least one of the
    # user's enrolled courses) ---
    learning_path_details = []
    if enrolled_course_ids:
        path_ids = await db.scalars(
            select(LearningPathCourse.learning_path_id)
            .join(LearningPath, LearningPath.id == LearningPathCourse.learning_path_id)
            .where(
                LearningPathCourse.course_id.in_(enrolled_course_ids),
                LearningPath.status == LearningPathStatus.PUBLISHED,
            )
            .distinct()
        )
        path_ids = list(path_ids)
        if path_ids:
            paths = list(
                await db.scalars(
                    select(LearningPath)
                    .options(selectinload(LearningPath.items))
                    .where(LearningPath.id.in_(path_ids))
                )
            )
            enrolled_set = set(enrolled_course_ids)
            for path in paths:
                path_course_ids = [item.course_id for item in path.items]
                enrolled_in_path = [cid for cid in path_course_ids if cid in enrolled_set]
                completed_in_path = sum(
                    1
                    for cid in enrolled_in_path
                    if total_lessons_by_course.get(cid, 0) > 0
                    and completed_by_course.get(cid, 0) >= total_lessons_by_course.get(cid, 0)
                )
                learning_path_details.append(
                    AdminLearningPathProgress(
                        id=path.id,
                        title=path.title,
                        kind=path.kind.value,
                        total_courses=len(path_course_ids),
                        enrolled_courses=len(enrolled_in_path),
                        completed_courses=completed_in_path,
                        percent=(
                            round(completed_in_path / len(path_course_ids) * 100, 1)
                            if path_course_ids
                            else 0.0
                        ),
                    )
                )

    # --- Cart ---
    cart_items = list(
        await db.scalars(
            select(CartItem)
            .options(selectinload(CartItem.course), selectinload(CartItem.classroom))
            .where(CartItem.user_id == user_id)
            .order_by(CartItem.created_at.desc())
        )
    )
    cart_item_details = [
        AdminCartItemDetail(
            id=c.id,
            course_id=c.course_id,
            course_title=c.course.title if c.course else None,
            classroom_id=c.classroom_id,
            classroom_title=c.classroom.title if c.classroom else None,
            created_at=c.created_at,
        )
        for c in cart_items
    ]

    # --- Orders ---
    orders = list(
        await db.scalars(
            select(Order)
            .options(selectinload(Order.course), selectinload(Order.classroom))
            .where(Order.user_id == user_id)
            .order_by(Order.created_at.desc())
        )
    )
    order_details = [
        AdminOrderDetail(
            id=o.id,
            course_id=o.course_id,
            course_title=o.course.title if o.course else None,
            classroom_id=o.classroom_id,
            classroom_title=o.classroom.title if o.classroom else None,
            amount=o.amount,
            currency=o.currency,
            status=o.status.value,
            payment_method=o.payment_method.value,
            created_at=o.created_at,
            paid_at=o.paid_at,
        )
        for o in orders
    ]

    # --- Subscriptions (full history) ---
    subscriptions = list(
        await db.scalars(
            select(Subscription)
            .where(Subscription.user_id == user_id)
            .order_by(Subscription.created_at.desc())
        )
    )
    subscription_details = [
        AdminSubscriptionDetail(
            id=s.id,
            plan=s.plan.value,
            status=s.status.value,
            source=s.source.value,
            amount=s.amount,
            currency=s.currency,
            current_period_end=s.current_period_end,
            created_at=s.created_at,
            cancelled_at=s.cancelled_at,
            note=s.note,
        )
        for s in subscriptions
    ]

    # --- Certificates ---
    certificates = list(
        await db.scalars(
            select(Certificate)
            .where(Certificate.user_id == user_id)
            .order_by(Certificate.issued_at.desc())
        )
    )
    certificate_details = [
        AdminCertificateDetail(
            id=c.id,
            certificate_number=c.certificate_number,
            title=c.title,
            course_id=c.course_id,
            classroom_id=c.classroom_id,
            status=c.status.value,
            pdf_url=c.pdf_url,
            issued_at=c.issued_at,
        )
        for c in certificates
    ]

    # --- Candidate / student profile ---
    profile = await db.scalar(
        select(StudentProfile)
        .options(selectinload(StudentProfile.skills))
        .where(StudentProfile.user_id == user_id)
    )
    candidate_profile = (
        AdminCandidateProfileDetail(
            headline=profile.headline,
            resume_url=profile.resume_url,
            resume_file_name=profile.resume_file_name,
            linkedin_url=profile.linkedin_url,
            portfolio_url=profile.portfolio_url,
            skills=[tag.name for tag in profile.skills],
            updated_at=profile.updated_at,
        )
        if profile
        else None
    )

    now = datetime.now(timezone.utc)
    live_subscription = next(
        (
            s
            for s in subscriptions
            if s.status in (SubscriptionStatus.CREATED, SubscriptionStatus.ACTIVE)
            and (s.current_period_end is None or s.current_period_end > now)
        ),
        None,
    )
    is_premium = await has_premium(db, user)
    paid_orders = [o for o in orders if o.status == OrderStatus.PAID]

    return AdminUserDetail(
        id=user.id,
        name=user.name,
        email=user.email,
        phone_number=user.phone_number,
        role=user.role,
        auth_provider="google" if user.google_sub else "password",
        created_at=user.created_at,
        enrollments_count=sum(1 for e in enrollments if e.status == EnrollmentStatus.ACTIVE),
        certificates_count=sum(1 for c in certificates if c.status == CertificateStatus.ISSUED),
        orders_count=len(paid_orders),
        total_spent=sum((o.amount for o in paid_orders), Decimal("0")),
        is_premium=is_premium,
        active_subscription=(
            AdminSubscriptionSummary(
                plan=live_subscription.plan.value,
                status=live_subscription.status.value,
                source=live_subscription.source.value,
                current_period_end=live_subscription.current_period_end,
            )
            if live_subscription
            else None
        ),
        student_profile=(
            AdminStudentProfileSummary(
                headline=profile.headline,
                resume_url=profile.resume_url,
                linkedin_url=profile.linkedin_url,
                portfolio_url=profile.portfolio_url,
            )
            if profile
            else None
        ),
        enrollments=enrollment_details,
        quiz_attempts=quiz_attempt_details,
        learning_paths=learning_path_details,
        cart_items=cart_item_details,
        orders=order_details,
        subscriptions=subscription_details,
        certificates=certificate_details,
        candidate_profile=candidate_profile,
        community_banned=bool(user.community_banned),
        two_factor_enabled=user.totp_enabled_at is not None,
        last_active_at=user.last_active_at,
    )


@router.post("/users", response_model=AdminUserRead, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: AdminUserCreate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminUserRead:
    existing = await db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        phone_number=payload.phone_number,
        role=payload.role,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    return AdminUserRead(
        id=user.id,
        name=user.name,
        email=user.email,
        phone_number=user.phone_number,
        role=user.role,
        auth_provider="password",
        created_at=user.created_at,
        enrollments_count=0,
        certificates_count=0,
        orders_count=0,
        total_spent=Decimal("0"),
        is_premium=user.role == Role.ADMIN,  # a new user has no pass yet
        active_subscription=None,
        student_profile=None,
    )


@router.post("/users/{user_id}/reset-password", status_code=status.HTTP_204_NO_CONTENT)
async def reset_user_password(
    user_id: UUID,
    payload: AdminPasswordReset,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    user.password_hash = hash_password(payload.new_password)
    await db.commit()

    trigger_email("password_changed", user.email, {"user_name": user.name})


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: UUID,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot delete your own account"
        )

    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    await db.delete(user)
    try:
        await db.commit()
    except IntegrityError:
        # No cascading deletes are configured for users.id foreign keys (see
        # enrollments, orders, certificates, courses.instructor_id, etc.) --
        # by design, so we never silently destroy financial/academic/content
        # records. Surface a clear 409 instead of a raw DB error.
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Cannot delete this user: they still have related records "
                "(enrollments, orders, certificates, authored content, etc.). "
                "Remove or reassign those first."
            ),
        )


@router.post("/users/{user_id}/reset-2fa", status_code=status.HTTP_204_NO_CONTENT)
async def reset_user_two_factor(
    user_id: UUID,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Switches another account's two-step sign-in off (lost phone and
    backup codes). They sign in with just their password next time and,
    as an admin, see the banner asking them to set it up again (P6-07).
    Not for your own account: that would let a stolen session undo it."""
    from app.services.two_factor import clear_two_factor, notify_two_factor_reset

    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You can't reset your own two-step sign-in. Replace your authenticator in Security instead.",
        )
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.totp_enabled_at is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Two-step sign-in is not on for this user.")
    clear_two_factor(user)
    await db.commit()
    logging.getLogger(__name__).warning("Admin %s reset two-step sign-in for user %s", admin.id, user.id)
    notify_two_factor_reset(user, admin)
