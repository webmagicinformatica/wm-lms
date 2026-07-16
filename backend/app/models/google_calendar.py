import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GoogleCalendarSettings(Base):
    """Single global row holding the connected Google account's OAuth state
    -- there is exactly one Google Calendar connection for the whole app,
    admin-managed at /admin/google-calendar. A separate connection from
    GoogleContactsSettings (different OAuth client/scope), matching this
    codebase's one-client-per-capability convention. `encrypted_refresh_token`
    is Fernet-encrypted at rest (see app.core.crypto)."""

    __tablename__ = "google_calendar_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    connected_email: Mapped[str] = mapped_column(String(255), default="")
    encrypted_refresh_token: Mapped[str] = mapped_column(Text, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    # Extra attendee added to every Talk to Advisor invite (Office Hours has
    # its own per-instructor equivalent -- see User.calendar_cc_email).
    cc_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # {{placeholder}} templates rendered via app.services.mailer.render_template
    # -- instructor: {{instructor_name}}, {{student_name}}, {{topic}}.
    # advisor: {{name}}, {{advisor_name}}.
    instructor_event_title: Mapped[str] = mapped_column(
        String(500), default="1:1 session with {{instructor_name}}"
    )
    advisor_event_title: Mapped[str] = mapped_column(String(500), default="Advisor call with {{name}}")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class GoogleCalendarOAuthState(Base):
    """Single-use CSRF token, checked and deleted on callback -- mirrors
    GoogleContactsOAuthState."""

    __tablename__ = "google_calendar_oauth_states"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    state: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class GoogleCalendarSyncStatus(str, enum.Enum):
    SENT = "SENT"
    FAILED = "FAILED"


class GoogleCalendarSyncLog(Base):
    """Append-only record of every Meet/calendar-event creation attempt,
    written regardless of outcome -- the only way to see from the admin
    panel whether a booking actually got a calendar event. Mirrors
    GoogleContactSyncLog."""

    __tablename__ = "google_calendar_sync_logs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    source: Mapped[str] = mapped_column(String(64), index=True)
    summary: Mapped[str] = mapped_column(String(255), default="")
    attendees: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[GoogleCalendarSyncStatus] = mapped_column(
        Enum(GoogleCalendarSyncStatus, name="google_calendar_sync_status")
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )
