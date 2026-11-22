import enum
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import Boolean, Date, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class PushSubscription(Base):
    """One browser (or installed app) that agreed to receive Web Push
    notifications. Visitors can subscribe without an account (user_id null);
    a subscription is linked to the user when they subscribe while logged in.
    Subscriptions the push service reports as gone (404/410) are deleted."""

    __tablename__ = "push_subscriptions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    endpoint: Mapped[str] = mapped_column(Text, unique=True)
    p256dh: Mapped[str] = mapped_column(String(255))
    auth: Mapped[str] = mapped_column(String(255))
    user_agent: Mapped[str | None] = mapped_column(String(512), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    last_success_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    failure_count: Mapped[int] = mapped_column(Integer, default=0)


class NotificationSettings(Base):
    """Singleton: Admin > Notifications. Also holds the VAPID key pair the
    server signs pushes with -- generated on first use, so nothing has to be
    configured in the environment."""

    __tablename__ = "notification_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    vapid_public_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    vapid_private_key: Mapped[str | None] = mapped_column(Text, nullable=True)

    # New course published -> push to every subscriber (+ email its waitlist).
    new_course_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    new_course_title: Mapped[str] = mapped_column(String(120), default="New course: {{course_title}}")
    new_course_body: Mapped[str] = mapped_column(
        String(300), default="Start learning for free. Video lessons, hands-on labs and a certificate."
    )

    # "Come back" reminder for students who haven't opened a lesson lately.
    inactivity_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    inactivity_days: Mapped[int] = mapped_column(Integer, default=7)
    inactivity_max_reminders: Mapped[int] = mapped_column(Integer, default=3)
    # Students without push get the reminder by email instead.
    inactivity_email_fallback: Mapped[bool] = mapped_column(Boolean, default=True)
    inactivity_title: Mapped[str] = mapped_column(String(120), default="Pick up where you left off")
    inactivity_body: Mapped[str] = mapped_column(
        String(300), default="Your next lesson in {{course_title}} is waiting. A few minutes today keeps it going."
    )
    inactivity_last_run_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Daily report email (yesterday's visitors, sign-ups, enrollments...) to
    # the admin notification address, each morning India time.
    daily_report_enabled: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    daily_report_last_sent_on: Mapped[date | None] = mapped_column(Date, nullable=True)


class NotificationKind(str, enum.Enum):
    NEW_COURSE = "NEW_COURSE"
    INACTIVITY = "INACTIVITY"
    BROADCAST = "BROADCAST"
    TEST = "TEST"


class NotificationLog(Base):
    """One row per notification run (a course announcement, a day's
    reminders, a broadcast, a test), with how many devices/emails it reached."""

    __tablename__ = "notification_log"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    kind: Mapped[NotificationKind] = mapped_column(Enum(NotificationKind, name="notification_kind"))
    title: Mapped[str] = mapped_column(String(255))
    body: Mapped[str] = mapped_column(Text, default="")
    url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    push_sent: Mapped[int] = mapped_column(Integer, default=0)
    push_failed: Mapped[int] = mapped_column(Integer, default=0)
    emails_queued: Mapped[int] = mapped_column(Integer, default=0)
    created_by_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)


class NotificationDelivery(Base):
    """One reminder sent to one student (come-back reminders), so the admin
    can see who was reminded, whether they clicked it, and whether they came
    back and opened a lesson afterwards. The link in the push/email points at
    /r/<id>, which records the click and redirects to the course."""

    __tablename__ = "notification_deliveries"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    log_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("notification_log.id", ondelete="SET NULL"), nullable=True, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("courses.id", ondelete="SET NULL"), nullable=True
    )
    kind: Mapped[NotificationKind] = mapped_column(
        Enum(NotificationKind, name="notification_kind", create_type=False)
    )
    # "push" or "email": how this reminder reached them.
    channel: Mapped[str] = mapped_column(String(16))
    target_url: Mapped[str] = mapped_column(String(1024))
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)
    clicked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # First time they opened a lesson/lab/quiz after this reminder.
    returned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
