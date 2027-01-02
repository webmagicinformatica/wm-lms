"""Admin dashboard + admin-wide search.

Everything here is computed with SQL aggregates (COUNT/SUM/GROUP BY) so the
dashboard stays a handful of cheap queries regardless of table sizes -- the
old dashboard page fetched full course/event/job/candidate lists just to
call .length on them.
"""

from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Query
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.routes.analytics import RangeKey, _resolve_range
from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern, prefix_pattern
from app.database import get_db
from app.models.advisor import AdvisorEnquiry, AdvisorEnquiryStatus
from app.models.certification import Certification
from app.models.classroom import Classroom
from app.models.community import CommunityReport, CommunityReportStatus
from app.models.course import Course, CourseStatus
from app.models.course_review import CourseReview, CourseReviewStatus
from app.models.course_waitlist import CourseWaitlistEntry
from app.models.db_backup import BackupStatus, DbBackup
from app.models.enrollment import Enrollment
from app.models.error_log import AppErrorLog
from app.models.event import Event
from app.models.event_registration import EventRegistration
from app.models.job import JobOpportunity, JobStatus
from app.models.lead_form import LeadForm, LeadSubmission
from app.models.learning_path import LearningPath
from app.models.lesson_progress import LessonProgress
from app.models.order import Order, OrderStatus
from app.models.student_profile import StudentProfile
from app.models.subscription import Subscription, SubscriptionStatus
from app.models.user import Role, User
from app.schemas.admin_dashboard import (
    AdminDashboard,
    AdminNavBadges,
    AdminSearchResponse,
    AdminSearchResult,
    AttentionItem,
    DashboardCounts,
    DashboardEvent,
    DashboardKpis,
    DashboardOrder,
    DecimalTrend,
    IntTrend,
    WeeklyPoint,
)

router = APIRouter(prefix="/api/admin", tags=["admin-dashboard"])

WEEKS_IN_SERIES = 12
SEARCH_LIMIT_PER_KIND = 5


def _pct(current: float, previous: float) -> float | None:
    return round((current - previous) / previous * 100, 1) if previous else None


def _int_trend(current: int, previous: int) -> IntTrend:
    return IntTrend(current=current, previous=previous, change_percent=_pct(current, previous))


def _day_start(day: date) -> datetime:
    return datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc)


def _plural(count: int, word: str, plural: str | None = None) -> str:
    return f"{count} {word if count == 1 else (plural or word + 's')}"


def _ago(moment: datetime, now: datetime) -> str:
    seconds = max(0, int((now - moment).total_seconds()))
    if seconds < 3600:
        return _plural(max(1, seconds // 60), "minute") + " ago"
    if seconds < 86400:
        return _plural(seconds // 3600, "hour") + " ago"
    return _plural(seconds // 86400, "day") + " ago"


async def _nav_badges(db: AsyncSession, now: datetime) -> AdminNavBadges:
    community_reports = await db.scalar(
        select(func.count(CommunityReport.id)).where(CommunityReport.status == CommunityReportStatus.PENDING)
    ) or 0
    advisor_enquiries = await db.scalar(
        select(func.count(AdvisorEnquiry.id)).where(AdvisorEnquiry.status == AdvisorEnquiryStatus.PENDING)
    ) or 0
    lead_submissions_7d = await db.scalar(
        select(func.count(LeadSubmission.id)).where(LeadSubmission.created_at >= now - timedelta(days=7))
    ) or 0
    errors_24h = await db.scalar(
        select(func.count(AppErrorLog.id)).where(AppErrorLog.created_at >= now - timedelta(hours=24))
    ) or 0
    last_backup_status = await db.scalar(
        select(DbBackup.status).order_by(DbBackup.started_at.desc()).limit(1)
    )
    course_reviews_pending = await db.scalar(
        select(func.count(CourseReview.id)).where(CourseReview.status == CourseReviewStatus.PENDING)
    ) or 0
    return AdminNavBadges(
        community_reports=community_reports,
        course_reviews_pending=course_reviews_pending,
        advisor_enquiries=advisor_enquiries,
        lead_submissions_7d=lead_submissions_7d,
        errors_24h=errors_24h,
        backup_failed=last_backup_status == BackupStatus.FAILED,
    )


async def _counts(db: AsyncSession, now: datetime) -> DashboardCounts:
    courses, published_courses = (
        await db.execute(
            select(
                func.count(Course.id),
                func.count(Course.id).filter(Course.status == CourseStatus.PUBLISHED),
            )
        )
    ).one()
    jobs, open_jobs = (
        await db.execute(
            select(
                func.count(JobOpportunity.id),
                func.count(JobOpportunity.id).filter(JobOpportunity.status == JobStatus.PUBLISHED),
            )
        )
    ).one()
    return DashboardCounts(
        courses=courses,
        published_courses=published_courses,
        classrooms=await db.scalar(select(func.count(Classroom.id))) or 0,
        upcoming_events=await db.scalar(select(func.count(Event.id)).where(Event.starts_at > now)) or 0,
        learning_paths=await db.scalar(select(func.count(LearningPath.id))) or 0,
        certifications=await db.scalar(select(func.count(Certification.id))) or 0,
        jobs=jobs,
        open_jobs=open_jobs,
        candidates=await db.scalar(select(func.count(StudentProfile.id))) or 0,
    )


async def _kpis(
    db: AsyncSession, start: datetime, end: datetime, prev_start: datetime, prev_end: datetime
) -> DashboardKpis:
    paid_moment = func.coalesce(Order.paid_at, Order.created_at)

    async def revenue_between(a: datetime, b: datetime) -> Decimal:
        value = await db.scalar(
            select(func.coalesce(func.sum(Order.amount), 0)).where(
                Order.status == OrderStatus.PAID, paid_moment >= a, paid_moment < b
            )
        )
        return Decimal(value or 0)

    async def enrollments_between(a: datetime, b: datetime) -> int:
        return await db.scalar(
            select(func.count(Enrollment.id)).where(Enrollment.enrolled_at >= a, Enrollment.enrolled_at < b)
        ) or 0

    async def learners_between(a: datetime, b: datetime) -> int:
        return await db.scalar(
            select(func.count(func.distinct(LessonProgress.user_id))).where(
                LessonProgress.completed_at >= a, LessonProgress.completed_at < b
            )
        ) or 0

    revenue_now = await revenue_between(start, end)
    revenue_prev = await revenue_between(prev_start, prev_end)

    active_subs_now = await db.scalar(
        select(func.count(Subscription.id)).where(Subscription.status == SubscriptionStatus.ACTIVE)
    ) or 0
    # Approximation of "active at the start of the range": subscriptions that
    # had been activated (anything past CREATED) before the range began and
    # weren't cancelled before it. There is no status history table.
    active_subs_at_start = await db.scalar(
        select(func.count(Subscription.id)).where(
            Subscription.status != SubscriptionStatus.CREATED,
            Subscription.created_at < start,
            or_(Subscription.cancelled_at.is_(None), Subscription.cancelled_at >= start),
        )
    ) or 0

    return DashboardKpis(
        revenue=DecimalTrend(
            current=revenue_now,
            previous=revenue_prev,
            change_percent=_pct(float(revenue_now), float(revenue_prev)),
        ),
        new_enrollments=_int_trend(
            await enrollments_between(start, end), await enrollments_between(prev_start, prev_end)
        ),
        active_learners=_int_trend(
            await learners_between(start, end), await learners_between(prev_start, prev_end)
        ),
        active_subscriptions=_int_trend(active_subs_now, active_subs_at_start),
    )


async def _attention(db: AsyncSession, now: datetime, badges: AdminNavBadges) -> list[AttentionItem]:
    items: list[AttentionItem] = []

    if badges.backup_failed:
        last = await db.scalar(select(DbBackup).order_by(DbBackup.started_at.desc()).limit(1))
        if last is not None:
            reason = (last.error_message or "Backup failed").strip().splitlines()[0][:120]
            items.append(
                AttentionItem(
                    key="backup",
                    severity="critical",
                    title=f"Last {last.trigger.value.lower()} backup failed",
                    detail=f"{reason} · {_ago(last.started_at, now)}",
                    cta="View",
                    href="/admin/backups",
                )
            )

    if badges.community_reports:
        oldest = await db.scalar(
            select(func.min(CommunityReport.created_at)).where(
                CommunityReport.status == CommunityReportStatus.PENDING
            )
        )
        items.append(
            AttentionItem(
                key="community",
                severity="critical",
                title=_plural(badges.community_reports, "reported community post"),
                detail=f"Oldest reported {_ago(oldest, now)}" if oldest else "Awaiting review",
                cta="Review",
                href="/admin/community",
                count=badges.community_reports,
            )
        )

    if badges.course_reviews_pending:
        items.append(
            AttentionItem(
                key="course_reviews",
                severity="warning",
                title=_plural(badges.course_reviews_pending, "course review") + " to approve",
                detail="Shown on the course page once approved",
                cta="Review",
                href="/admin/ratings/courses?status=PENDING",
                count=badges.course_reviews_pending,
            )
        )

    if badges.advisor_enquiries:
        stale = await db.scalar(
            select(func.count(AdvisorEnquiry.id)).where(
                AdvisorEnquiry.status == AdvisorEnquiryStatus.PENDING,
                AdvisorEnquiry.created_at < now - timedelta(hours=24),
            )
        ) or 0
        items.append(
            AttentionItem(
                key="enquiries",
                severity="warning",
                title=_plural(badges.advisor_enquiries, "new advisor enquiry", "new advisor enquiries"),
                detail=f"{stale} unanswered for over 24 hours" if stale else "All received in the last 24 hours",
                cta="Reply",
                href="/admin/advisor/enquiries",
                count=badges.advisor_enquiries,
            )
        )

    if badges.errors_24h:
        previous = await db.scalar(
            select(func.count(AppErrorLog.id)).where(
                AppErrorLog.created_at >= now - timedelta(hours=48),
                AppErrorLog.created_at < now - timedelta(hours=24),
            )
        ) or 0
        top_path = (
            await db.execute(
                select(AppErrorLog.path, func.count(AppErrorLog.id).label("n"))
                .where(AppErrorLog.created_at >= now - timedelta(hours=24), AppErrorLog.path != "")
                .group_by(AppErrorLog.path)
                .order_by(func.count(AppErrorLog.id).desc())
                .limit(1)
            )
        ).first()
        parts = []
        if top_path is not None:
            parts.append(f"Mostly {top_path[0]}")
        parts.append(f"{previous} the day before")
        items.append(
            AttentionItem(
                key="errors",
                severity="warning",
                title=f"{_plural(badges.errors_24h, 'app error')} in the last 24h",
                detail=" · ".join(parts),
                cta="Open log",
                href="/admin/errors",
                count=badges.errors_24h,
            )
        )

    if badges.lead_submissions_7d:
        top_form = (
            await db.execute(
                select(LeadForm.name, func.count(LeadSubmission.id))
                .join(LeadForm, LeadForm.id == LeadSubmission.lead_form_id)
                .where(LeadSubmission.created_at >= now - timedelta(days=7))
                .group_by(LeadForm.name)
                .order_by(func.count(LeadSubmission.id).desc())
                .limit(1)
            )
        ).first()
        items.append(
            AttentionItem(
                key="leads",
                severity="info",
                title=f"{_plural(badges.lead_submissions_7d, 'lead-form submission')} this week",
                detail=f"Most from “{top_form[0]}”" if top_form else "Last 7 days",
                cta="Open",
                href="/admin/lead-forms/submissions",
                count=badges.lead_submissions_7d,
            )
        )

    waitlists = (
        await db.execute(
            select(Course.id, Course.title, func.count(CourseWaitlistEntry.id))
            .join(Course, Course.id == CourseWaitlistEntry.course_id)
            .group_by(Course.id, Course.title)
            .order_by(func.count(CourseWaitlistEntry.id).desc())
            .limit(3)
        )
    ).all()
    for course_id, title, size in waitlists:
        items.append(
            AttentionItem(
                key=f"waitlist:{course_id}",
                severity="info",
                title=f"Waitlist: {title}",
                detail=f"{_plural(size, 'person', 'people')} waiting",
                cta="View",
                href="/admin/course-waitlist",
                count=size,
            )
        )

    return items


# Weekly chart buckets follow the business's local week (Mon 00:00 IST), not
# the server's/DB session's time zone -- otherwise an order paid at 02:00 IST
# on a Monday lands in the previous week.
SITE_TIMEZONE = "Asia/Kolkata"


async def _weekly(db: AsyncSession, now: datetime) -> list[WeeklyPoint]:
    site_tz = ZoneInfo(SITE_TIMEZONE)
    local_now = now.astimezone(site_tz)
    this_week = (local_now - timedelta(days=local_now.weekday())).date()
    weeks = [this_week - timedelta(weeks=i) for i in range(WEEKS_IN_SERIES - 1, -1, -1)]
    since = datetime.combine(weeks[0], time.min, tzinfo=site_tz)

    def _local_week(column):
        # timezone(zone, timestamptz) -> local wall-clock timestamp, so
        # date_trunc does not depend on the DB session's TimeZone setting.
        return func.date_trunc("week", func.timezone(SITE_TIMEZONE, column))

    paid_moment = func.coalesce(Order.paid_at, Order.created_at)
    revenue_week = _local_week(paid_moment)
    revenue_rows = (
        await db.execute(
            select(revenue_week, func.sum(Order.amount))
            .where(Order.status == OrderStatus.PAID, paid_moment >= since)
            .group_by(revenue_week)
        )
    ).all()
    enroll_week = _local_week(Enrollment.enrolled_at)
    enroll_rows = (
        await db.execute(
            select(enroll_week, func.count(Enrollment.id))
            .where(Enrollment.enrolled_at >= since)
            .group_by(enroll_week)
        )
    ).all()

    def _key(value: datetime | date) -> date:
        return value.date() if isinstance(value, datetime) else value

    revenue_by_week = {_key(row[0]): Decimal(row[1] or 0) for row in revenue_rows}
    enroll_by_week = {_key(row[0]): row[1] for row in enroll_rows}
    return [
        WeeklyPoint(
            week_start=week,
            revenue=revenue_by_week.get(week, Decimal("0")),
            enrollments=enroll_by_week.get(week, 0),
        )
        for week in weeks
    ]


async def _latest_orders(db: AsyncSession) -> list[DashboardOrder]:
    rows = (
        await db.execute(
            select(Order, User.name, User.email, Course.title, Classroom.title, LearningPath.title)
            .join(User, User.id == Order.user_id)
            .outerjoin(Course, Course.id == Order.course_id)
            .outerjoin(Classroom, Classroom.id == Order.classroom_id)
            .outerjoin(LearningPath, LearningPath.id == Order.learning_path_id)
            .order_by(Order.created_at.desc())
            .limit(5)
        )
    ).all()
    return [
        DashboardOrder(
            id=order.id,
            user_id=order.user_id,
            customer_name=name,
            customer_email=email,
            item_title=course_title or classroom_title or path_title or "—",
            amount=order.amount,
            currency=order.currency,
            status=order.status.value,
            created_at=order.created_at,
        )
        for order, name, email, course_title, classroom_title, path_title in rows
    ]


async def _upcoming_events(db: AsyncSession, now: datetime) -> list[DashboardEvent]:
    registrations = (
        select(func.count(EventRegistration.id))
        .where(EventRegistration.event_id == Event.id)
        .correlate(Event)
        .scalar_subquery()
    )
    rows = (
        await db.execute(
            select(Event, registrations).where(Event.starts_at > now).order_by(Event.starts_at.asc()).limit(3)
        )
    ).all()
    return [
        DashboardEvent(
            id=event.id,
            title=event.title,
            type=event.type.value,
            starts_at=event.starts_at,
            registration_count=count or 0,
        )
        for event, count in rows
    ]


@router.get("/dashboard", response_model=AdminDashboard)
async def admin_dashboard(
    range: RangeKey = Query(default="30d"),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminDashboard:
    now = datetime.now(timezone.utc)
    range_start, range_end, prev_start, prev_end = _resolve_range(range, None, None)
    start_dt = _day_start(range_start)
    end_dt = _day_start(range_end + timedelta(days=1))
    prev_start_dt = _day_start(prev_start)
    prev_end_dt = _day_start(prev_end + timedelta(days=1))

    badges = await _nav_badges(db, now)
    return AdminDashboard(
        range_start=range_start,
        range_end=range_end,
        counts=await _counts(db, now),
        kpis=await _kpis(db, start_dt, end_dt, prev_start_dt, prev_end_dt),
        attention=await _attention(db, now, badges),
        badges=badges,
        weekly=await _weekly(db, now),
        latest_orders=await _latest_orders(db),
        upcoming_events=await _upcoming_events(db, now),
    )


@router.get("/dashboard/badges", response_model=AdminNavBadges)
async def admin_nav_badges(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminNavBadges:
    return await _nav_badges(db, datetime.now(timezone.utc))


@router.get("/search", response_model=AdminSearchResponse)
async def admin_search(
    q: str = Query(min_length=1, max_length=100),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminSearchResponse:
    """Command-palette search across users, orders and courses. Each kind is
    capped at SEARCH_LIMIT_PER_KIND rows; admin page names are matched
    client-side."""
    term = q.strip()
    if not term:
        return AdminSearchResponse(query=q, results=[])
    pattern = contains_pattern(term)
    results: list[AdminSearchResult] = []

    users = await db.scalars(
        select(User)
        .where(or_(User.name.ilike(pattern, escape=LIKE_ESCAPE), User.email.ilike(pattern, escape=LIKE_ESCAPE)))
        .order_by(User.created_at.desc())
        .limit(SEARCH_LIMIT_PER_KIND)
    )
    for user in users:
        results.append(
            AdminSearchResult(
                kind="user",
                id=user.id,
                title=user.name,
                subtitle=f"{user.email} · {user.role.value.title()}",
                href=f"/admin/users/{user.id}",
            )
        )

    order_rows = (
        await db.execute(
            select(Order, User.name, User.email, Course.title, Classroom.title, LearningPath.title)
            .join(User, User.id == Order.user_id)
            .outerjoin(Course, Course.id == Order.course_id)
            .outerjoin(Classroom, Classroom.id == Order.classroom_id)
            .outerjoin(LearningPath, LearningPath.id == Order.learning_path_id)
            .where(
                or_(
                    cast(Order.id, String).ilike(prefix_pattern(term), escape=LIKE_ESCAPE),
                    User.email.ilike(pattern, escape=LIKE_ESCAPE),
                    User.name.ilike(pattern, escape=LIKE_ESCAPE),
                    Course.title.ilike(pattern, escape=LIKE_ESCAPE),
                    Classroom.title.ilike(pattern, escape=LIKE_ESCAPE),
                    LearningPath.title.ilike(pattern, escape=LIKE_ESCAPE),
                )
            )
            .order_by(Order.created_at.desc())
            .limit(SEARCH_LIMIT_PER_KIND)
        )
    ).all()
    for order, name, email, course_title, classroom_title, path_title in order_rows:
        item = course_title or classroom_title or path_title or "Order"
        results.append(
            AdminSearchResult(
                kind="order",
                id=order.id,
                title=f"{item} · {order.currency} {order.amount}",
                subtitle=f"{name} ({email}) · {order.status.value.title()} · #{str(order.id)[:8]}",
                # Orders have no detail page; the customer's page lists them.
                href=f"/admin/users/{order.user_id}",
            )
        )

    courses = await db.scalars(
        select(Course)
        .where(or_(Course.title.ilike(pattern, escape=LIKE_ESCAPE), Course.slug.ilike(pattern, escape=LIKE_ESCAPE)))
        .order_by(Course.updated_at.desc())
        .limit(SEARCH_LIMIT_PER_KIND)
    )
    for course in courses:
        results.append(
            AdminSearchResult(
                kind="course",
                id=course.id,
                title=course.title,
                subtitle=f"Course · {course.status.value.replace('_', ' ').title()}",
                href=f"/instructor/courses/{course.id}/edit",
            )
        )

    return AdminSearchResponse(query=q, results=results)

