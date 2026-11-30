import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, BigInteger, Boolean, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Role(str, enum.Enum):
    ADMIN = "ADMIN"
    INSTRUCTOR = "INSTRUCTOR"
    STUDENT = "STUDENT"


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    google_sub: Mapped[str | None] = mapped_column(String(255), unique=True, index=True, nullable=True)
    role: Mapped[Role] = mapped_column(Enum(Role, name="role"), default=Role.STUDENT)
    # Blocks posting/replying/upvoting/reporting in Community (set by an
    # admin from the community post browser), while leaving read access and
    # every other part of the account untouched.
    community_banned: Mapped[bool] = mapped_column(Boolean, default=False)
    # Instructor-only in practice: an extra attendee this instructor wants
    # cc'd on every Google Calendar invite for their own office-hours
    # bookings (see api/routes/instructor_slots.py::book_slot). Admin can
    # also set this on an instructor's behalf, same override pattern as
    # InstructorSlot. Talk to Advisor has its own separate, global
    # equivalent -- GoogleCalendarSettings.cc_email.
    calendar_cc_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Referrals (app/services/referrals.py): this user's share code, created
    # on first use, and who referred them (set once, at sign-up).
    referral_code: Mapped[str | None] = mapped_column(String(16), unique=True, index=True, nullable=True)
    referred_by_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    # Last time the user opened a lesson, lab or quiz (updated at most hourly).
    # Drives the weekly "pick up where you left off" reminder.
    last_active_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Reminders sent since the user was last active; capped by
    # NotificationSettings.inactivity_max_reminders and reset on activity.
    inactivity_reminders_sent: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    last_inactivity_reminder_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Per-student notification preferences (My Profile > Notifications).
    # All default on -- what every account received before they existed.
    # Honoured by app/services/notifications.py.
    notify_reminders_push: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    notify_reminders_email: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    notify_new_courses_push: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    notify_announcements_push: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    # Premium Career notifications (app/services/premium_notifications.py):
    # first-week tips, value alerts (job matches, application follow-ups,
    # "add these skills to your CV") and pass expiry reminders. The welcome /
    # renewal receipt always goes.
    premium_tips_email: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    premium_value_alerts: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    premium_expiry_reminders: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    # The dashboard's Premium "Getting started" checklist, hidden for good.
    premium_checklist_dismissed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Two-step sign-in (P6-07, app/services/two_factor.py), admins and
    # instructors only. Secrets are encrypted with core.crypto (like AI keys);
    # backup codes are stored only as HMACs. totp_enabled_at set = every
    # access/refresh token must carry the "mfa" claim (core/deps.py).
    totp_secret: Mapped[str | None] = mapped_column(Text, nullable=True)
    totp_pending_secret: Mapped[str | None] = mapped_column(Text, nullable=True)
    totp_enabled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Last accepted time step, so a code can't be used twice.
    totp_last_step: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    totp_backup_codes: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    # Wrong codes in a row (reset on success) and the lock they trip: 10
    # failures lock code entry for 15 minutes and email the account. Kept in
    # the database so a restart or deploy doesn't reset the count.
    totp_failed_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    totp_locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
