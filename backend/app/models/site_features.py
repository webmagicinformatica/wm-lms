import uuid

from decimal import Decimal

from sqlalchemy import Boolean, Numeric
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SiteFeatures(Base):
    """Singleton row (same pattern as CatalogSettings) holding admin on/off
    switches for whole areas of the site. Switching an area off hides it in the
    UI and makes its public/student endpoints refuse requests; nothing is
    deleted, so switching it back on restores everything as it was.
    Admins always bypass the switches (see app.services.site_features)."""

    __tablename__ = "site_features"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # Live/instructor-led training: advisor & instructor slot booking, events
    # and demo lectures, classrooms (live cohort programs).
    live_training_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    # Selling subscription plans (pricing page, plan checkout, trials).
    subscriptions_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    # Every course enrolls for free regardless of its stored price. Prices are
    # kept, so switching this off restores them.
    all_courses_free: Mapped[bool] = mapped_column(Boolean, default=False)
    # Discussion threads under each lesson. Off hides them and blocks new
    # lesson posts; existing posts are kept. The main Community forum is
    # unaffected.
    lesson_discussions_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    # AI course assistant on lesson pages (app/services/course_assistant.py).
    # Off until the owner turns it on; it also needs ANTHROPIC_API_KEY.
    ai_assistant_enabled: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    # Premium Career (app/services/premium.py): prepaid 30/365-day passes that
    # unlock jobs matching, CV tools, interview prep, every mock-test pack and
    # the AI assistant. Off until launch; prices are admin-editable.
    premium_enabled: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    premium_monthly_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=399, server_default="399")
    premium_yearly_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=1999, server_default="1999")
