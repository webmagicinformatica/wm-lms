from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel


class DashboardCounts(BaseModel):
    courses: int
    published_courses: int
    classrooms: int
    upcoming_events: int
    learning_paths: int
    certifications: int
    jobs: int
    open_jobs: int
    candidates: int


class DecimalTrend(BaseModel):
    current: Decimal
    previous: Decimal
    change_percent: float | None  # None when previous == 0


class IntTrend(BaseModel):
    current: int
    previous: int
    change_percent: float | None


class DashboardKpis(BaseModel):
    revenue: DecimalTrend
    new_enrollments: IntTrend
    active_learners: IntTrend
    # current = active right now; previous = active at the start of the range
    # (created before it and not cancelled by then) -- the delta is net new.
    active_subscriptions: IntTrend


AttentionSeverity = Literal["critical", "warning", "info"]


class AttentionItem(BaseModel):
    key: str
    severity: AttentionSeverity
    title: str
    detail: str
    cta: str
    href: str
    count: int | None = None


class WeeklyPoint(BaseModel):
    week_start: date
    revenue: Decimal
    enrollments: int


class DashboardOrder(BaseModel):
    id: UUID
    user_id: UUID
    customer_name: str
    customer_email: str
    item_title: str
    amount: Decimal
    currency: str
    status: str
    created_at: datetime


class DashboardEvent(BaseModel):
    id: UUID
    title: str
    type: str
    starts_at: datetime
    registration_count: int


class AdminNavBadges(BaseModel):
    """Counts the admin sidebar shows next to nav items. Zero/false means no
    badge. Kept separate from the full dashboard so the layout can fetch it
    on every admin page cheaply."""

    community_reports: int
    course_reviews_pending: int
    advisor_enquiries: int
    lead_submissions_7d: int
    errors_24h: int
    backup_failed: bool


class AdminDashboard(BaseModel):
    range_start: date
    range_end: date
    counts: DashboardCounts
    kpis: DashboardKpis
    attention: list[AttentionItem]
    badges: AdminNavBadges
    weekly: list[WeeklyPoint]
    latest_orders: list[DashboardOrder]
    upcoming_events: list[DashboardEvent]


AdminSearchKind = Literal["user", "order", "course"]


class AdminSearchResult(BaseModel):
    kind: AdminSearchKind
    id: UUID
    title: str
    subtitle: str
    href: str


class AdminSearchResponse(BaseModel):
    query: str
    results: list[AdminSearchResult]
