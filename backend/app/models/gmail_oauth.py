import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GmailOAuthSettings(Base):
    """Single global row holding the connected Gmail account's OAuth state
    -- there is exactly one Gmail-send connection for the whole app,
    admin-managed at /admin/gmail. When connected and active, app.services
    .mailer sends every app email through this account's Gmail API instead
    of the raw-credentials SmtpSettings row (see mailer._resolve_channel).
    `encrypted_refresh_token` is Fernet-encrypted at rest (see
    app.core.crypto). Mirrors GoogleCalendarSettings/GoogleContactsSettings."""

    __tablename__ = "gmail_oauth_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    connected_email: Mapped[str] = mapped_column(String(255), default="")
    encrypted_refresh_token: Mapped[str] = mapped_column(Text, default="")
    # Display name for the "From" header -- the address itself is always
    # connected_email, since the Gmail API rejects a From that doesn't match
    # the authenticated account (or a verified alias).
    from_name: Mapped[str] = mapped_column(String(255), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class GmailOAuthState(Base):
    """Single-use CSRF token, checked and deleted on callback -- mirrors
    GoogleCalendarOAuthState."""

    __tablename__ = "gmail_oauth_states"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    state: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
