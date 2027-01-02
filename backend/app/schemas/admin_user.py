from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.user import Role
from app.schemas.user import _validate_phone_number


class AdminSubscriptionSummary(BaseModel):
    plan: str
    status: str
    source: str
    current_period_end: datetime | None


class AdminStudentProfileSummary(BaseModel):
    headline: str | None
    resume_url: str | None
    linkedin_url: str | None
    portfolio_url: str | None


class AdminUserRead(BaseModel):
    id: UUID
    name: str
    email: str
    phone_number: str | None
    role: Role
    auth_provider: str
    created_at: datetime
    enrollments_count: int
    certificates_count: int
    orders_count: int
    total_spent: Decimal
    # services/premium.has_premium: admin, or a live Premium pass.
    is_premium: bool
    active_subscription: AdminSubscriptionSummary | None
    student_profile: AdminStudentProfileSummary | None
    community_banned: bool = False
    last_active_at: datetime | None = None

    model_config = {"from_attributes": True}


class AdminUserListSummary(BaseModel):
    total_users: int
    premium_count: int
    google_count: int
    total_revenue: Decimal


class AdminUserListResponse(BaseModel):
    items: list[AdminUserRead]
    total: int
    page: int
    page_size: int
    summary: AdminUserListSummary


class AdminUserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)
    phone_number: str
    role: Role = Role.STUDENT

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, value: str) -> str:
        return _validate_phone_number(value)


class AdminUserBulkRoleUpdate(BaseModel):
    user_ids: list[UUID] = Field(min_length=1, max_length=500)
    role: Role


class AdminUserBulkRoleResult(BaseModel):
    updated: int
    skipped_self: bool


class AdminPasswordReset(BaseModel):
    new_password: str = Field(min_length=8)


class AdminEnrollmentDetail(BaseModel):
    id: UUID
    course_id: UUID
    course_title: str
    source: str
    status: str
    enrolled_at: datetime
    completed_lessons: int
    total_lessons: int
    # P10-25: percent counts lessons, labs and passed quizzes together.
    completed_labs: int = 0
    total_labs: int = 0
    completed_quizzes: int = 0
    total_quizzes: int = 0
    percent: float


class AdminQuizAttemptDetail(BaseModel):
    id: UUID
    quiz_id: UUID
    quiz_title: str
    course_id: UUID | None
    course_title: str | None
    score: int
    total: int
    passed: bool
    is_practice: bool
    created_at: datetime


class AdminLearningPathProgress(BaseModel):
    id: UUID
    title: str
    kind: str
    total_courses: int
    enrolled_courses: int
    completed_courses: int
    percent: float


class AdminCartItemDetail(BaseModel):
    id: UUID
    course_id: UUID | None
    course_title: str | None
    classroom_id: UUID | None
    classroom_title: str | None
    created_at: datetime


class AdminOrderDetail(BaseModel):
    id: UUID
    learning_path_title: str | None = None
    course_id: UUID | None
    course_title: str | None
    classroom_id: UUID | None
    classroom_title: str | None
    amount: Decimal
    currency: str
    status: str
    payment_method: str
    created_at: datetime
    paid_at: datetime | None


class AdminSubscriptionDetail(BaseModel):
    id: UUID
    plan: str
    status: str
    source: str
    amount: Decimal
    currency: str
    current_period_end: datetime | None
    created_at: datetime
    cancelled_at: datetime | None
    note: str | None


class AdminCertificateDetail(BaseModel):
    id: UUID
    certificate_number: str
    title: str
    course_id: UUID | None
    classroom_id: UUID | None
    status: str
    pdf_url: str | None
    issued_at: datetime


class AdminCandidateProfileDetail(BaseModel):
    headline: str | None
    resume_url: str | None
    resume_file_name: str | None
    linkedin_url: str | None
    portfolio_url: str | None
    skills: list[str]
    updated_at: datetime


class AdminUserDetail(AdminUserRead):
    enrollments: list[AdminEnrollmentDetail]
    quiz_attempts: list[AdminQuizAttemptDetail]
    learning_paths: list[AdminLearningPathProgress]
    cart_items: list[AdminCartItemDetail]
    orders: list[AdminOrderDetail]
    subscriptions: list[AdminSubscriptionDetail]
    certificates: list[AdminCertificateDetail]
    candidate_profile: AdminCandidateProfileDetail | None
    # Two-step sign-in (P6-07) is on for this account.
    two_factor_enabled: bool = False
