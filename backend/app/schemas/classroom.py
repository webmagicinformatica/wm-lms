from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, model_validator

from app.models.batch import BatchStatus, DeliveryMode
from app.models.classroom import ClassroomStatus
from app.schemas.course import CourseCatalogItem, CourseRead
from app.schemas.lead_form import LeadFormPublicRead
from app.schemas.taxonomy import CategoryRead, TagRead, ToolRead, certs_field, tools_field


class ClassroomCreate(BaseModel):
    title: str
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    price: Decimal = Decimal("0")
    currency: str = "INR"
    category_id: UUID | None = None
    tag_names: list[str] = []
    tool_names: list[str] = []
    cert_names: list[str] = []
    certificate_enabled: bool = True


class ClassroomUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    price: Decimal | None = None
    currency: str | None = None
    status: ClassroomStatus | None = None
    category_id: UUID | None = None
    tag_names: list[str] | None = None
    tool_names: list[str] | None = None
    cert_names: list[str] | None = None
    certificate_enabled: bool | None = None
    company_ids: list[UUID] | None = None
    lead_form_id: UUID | None = None
    duration_text: str | None = None
    rating: Decimal | None = None
    rating_count: int | None = None
    learners_count: int | None = None
    highlights: list[str] | None = None
    who_this_is_for: list[str] | None = None
    prerequisites: list[str] | None = None
    skills_covered: list[str] | None = None
    hero_stats: list[dict] | None = None
    market_stats: list[dict] | None = None
    batch_profile: list[dict] | None = None
    career_support_features: list[dict] | None = None
    faqs: list[dict] | None = None
    financing_note: str | None = None
    installment_amount: Decimal | None = None
    installment_months: int | None = None
    brochure_file_url: str | None = None
    brochure_file_name: str | None = None


class ClassroomRead(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    price: Decimal
    currency: str
    status: ClassroomStatus
    category: CategoryRead | None
    tags: list[TagRead]
    tools: list[ToolRead] = tools_field()
    certs: list[ToolRead] = certs_field()
    certificate_enabled: bool

    model_config = {"from_attributes": True, "populate_by_name": True}


class ClassroomTestimonialCreate(BaseModel):
    author_name: str
    author_title: str | None = None
    author_company: str | None = None
    photo_url: str | None = None
    quote: str
    order: int = 0


class ClassroomTestimonialUpdate(BaseModel):
    author_name: str | None = None
    author_title: str | None = None
    author_company: str | None = None
    photo_url: str | None = None
    quote: str | None = None
    order: int | None = None


class ClassroomTestimonialRead(BaseModel):
    id: UUID
    classroom_id: UUID
    author_name: str
    author_title: str | None
    author_company: str | None
    photo_url: str | None
    quote: str
    order: int

    model_config = {"from_attributes": True}


class ClassroomItemAdd(BaseModel):
    course_id: UUID
    order: int = 0


class ClassroomItemRead(BaseModel):
    id: UUID
    course_id: UUID
    order: int
    course: CourseRead

    model_config = {"from_attributes": True}


# --- Classroom batches ---


class ClassroomBatchCreate(BaseModel):
    title: str
    delivery_mode: DeliveryMode
    start_date: datetime
    end_date: datetime | None = None
    location: str | None = None
    max_seats: int | None = None

    @model_validator(mode="after")
    def _location_required_when_offline(self) -> "ClassroomBatchCreate":
        if self.delivery_mode == DeliveryMode.OFFLINE and not self.location:
            raise ValueError("location is required for OFFLINE batches")
        return self


class ClassroomBatchUpdate(BaseModel):
    title: str | None = None
    delivery_mode: DeliveryMode | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    location: str | None = None
    max_seats: int | None = None
    status: BatchStatus | None = None


class ClassroomBatchRead(BaseModel):
    id: UUID
    classroom_id: UUID
    title: str
    delivery_mode: DeliveryMode
    start_date: datetime
    end_date: datetime | None
    location: str | None
    max_seats: int | None
    status: BatchStatus

    model_config = {"from_attributes": True}


class ClassroomDetailRead(ClassroomRead):
    items: list[ClassroomItemRead] = []
    batches: list[ClassroomBatchRead] = []
    testimonials: list[ClassroomTestimonialRead] = []
    hiring_partners: list[ToolRead] = []
    financing_partners: list[ToolRead] = []
    lead_form_id: UUID | None = None
    duration_text: str | None = None
    rating: Decimal | None = None
    rating_count: int | None = None
    learners_count: int | None = None
    highlights: list[str] = []
    who_this_is_for: list[str] = []
    prerequisites: list[str] = []
    skills_covered: list[str] = []
    hero_stats: list[dict] = []
    market_stats: list[dict] = []
    batch_profile: list[dict] = []
    career_support_features: list[dict] = []
    faqs: list[dict] = []
    financing_note: str | None = None
    installment_amount: Decimal | None = None
    installment_months: int | None = None
    brochure_file_url: str | None = None
    brochure_file_name: str | None = None


# --- Public catalog (unauthenticated-safe) ---


class ClassroomCatalogItem(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    price: Decimal
    currency: str
    category: CategoryRead | None = None
    course_count: int
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []

    model_config = {"from_attributes": True, "populate_by_name": True}


class ClassroomCatalogDetail(BaseModel):
    id: UUID
    title: str
    slug: str
    description: str | None
    thumbnail_url: str | None
    price: Decimal
    currency: str
    certificate_enabled: bool = True
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    tools: list[ToolRead] = []
    certs: list[ToolRead] = []
    courses: list[CourseCatalogItem] = []
    batches: list[ClassroomBatchRead] = []
    testimonials: list[ClassroomTestimonialRead] = []
    hiring_partners: list[ToolRead] = []
    financing_partners: list[ToolRead] = []
    lead_form: LeadFormPublicRead | None = None
    duration_text: str | None = None
    rating: Decimal | None = None
    rating_count: int | None = None
    learners_count: int | None = None
    highlights: list[str] = []
    who_this_is_for: list[str] = []
    prerequisites: list[str] = []
    skills_covered: list[str] = []
    hero_stats: list[dict] = []
    market_stats: list[dict] = []
    batch_profile: list[dict] = []
    career_support_features: list[dict] = []
    faqs: list[dict] = []
    financing_note: str | None = None
    installment_amount: Decimal | None = None
    installment_months: int | None = None
    brochure_file_url: str | None = None
    brochure_file_name: str | None = None

    model_config = {"from_attributes": True, "populate_by_name": True}
