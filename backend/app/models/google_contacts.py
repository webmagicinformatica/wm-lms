import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GoogleContactsSettings(Base):
    """Single global row holding the connected Google account's OAuth state
    -- there is exactly one Google Contacts connection for the whole app,
    admin-managed at /admin/google-contacts. `encrypted_refresh_token` is
    Fernet-encrypted at rest (see app.core.crypto) and never returned in
    plaintext by the read API. Mirrors SmtpSettings."""

    __tablename__ = "google_contacts_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    connected_email: Mapped[str] = mapped_column(String(255), default="")
    encrypted_refresh_token: Mapped[str] = mapped_column(Text, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class GoogleContactsOAuthState(Base):
    """Single-use CSRF token created when an admin clicks "Connect", checked
    (and deleted) when Google redirects back to our public callback route --
    the callback itself can't carry our normal Bearer auth since it's a
    plain browser navigation initiated by Google, so this row is the
    authorization boundary instead."""

    __tablename__ = "google_contacts_oauth_states"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    state: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class GoogleContactLink(Base):
    """Local dedup index: maps an email/phone we've seen to the Google
    People API resourceName we created for it, so a sync always knows
    whether to create a new contact or update an existing one without
    relying on Google's search API."""

    __tablename__ = "google_contact_links"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    resource_name: Mapped[str] = mapped_column(String(255))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class GoogleContactSyncStatus(str, enum.Enum):
    SENT = "SENT"
    FAILED = "FAILED"


class GoogleContactSyncLog(Base):
    """Append-only record of every contact sync attempt, written regardless
    of outcome -- the only way to see from the admin panel whether a form
    submission actually synced to Google Contacts. Mirrors EmailLog."""

    __tablename__ = "google_contact_sync_logs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    source: Mapped[str] = mapped_column(String(64), index=True)
    name: Mapped[str] = mapped_column(String(255), default="")
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[GoogleContactSyncStatus] = mapped_column(
        Enum(GoogleContactSyncStatus, name="google_contact_sync_status")
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )
