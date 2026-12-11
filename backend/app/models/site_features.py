import uuid


from sqlalchemy import Boolean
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
    # P6-22: courses on the public site. Off hides the catalog, course pages,
    # learning paths, career/certification tracks, homepage course sections and
    # course URLs in the sitemap, and refuses new enrolments and course
    # purchases. Enrolled learners keep full access to their courses.
    courses_visible: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    # P6-23: new account creation (email sign-up and first-time Google
    # sign-in). Off: existing users still log in.
    signups_enabled: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    # P6-24: every outbound email (app/services/mailer.py). Off: nothing is
    # sent (password resets included) except an admin's own test emails.
    emails_enabled: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
