import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SmtpProvider(str, enum.Enum):
    GMAIL = "GMAIL"
    SENDGRID = "SENDGRID"
    SES = "SES"
    CUSTOM = "CUSTOM"


class SmtpEncryption(str, enum.Enum):
    NONE = "NONE"
    SSL = "SSL"
    STARTTLS = "STARTTLS"


class SmtpSettings(Base):
    """Single global row holding the outbound mail server config -- there is
    exactly one active SMTP setup for the whole app, admin-editable at
    /admin/mail/smtp. `encrypted_password` is Fernet-encrypted at rest (see
    app.core.crypto) and never returned in plaintext by the read API."""

    __tablename__ = "smtp_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    provider: Mapped[SmtpProvider] = mapped_column(
        Enum(SmtpProvider, name="smtp_provider"), default=SmtpProvider.CUSTOM
    )
    host: Mapped[str] = mapped_column(String(255), default="")
    port: Mapped[int] = mapped_column(Integer, default=587)
    username: Mapped[str] = mapped_column(String(255), default="")
    encrypted_password: Mapped[str] = mapped_column(Text, default="")
    encryption: Mapped[SmtpEncryption] = mapped_column(
        Enum(SmtpEncryption, name="smtp_encryption"), default=SmtpEncryption.STARTTLS
    )
    from_email: Mapped[str] = mapped_column(String(255), default="")
    from_name: Mapped[str] = mapped_column(String(255), default="")
    # Where internally-directed notifications (e.g. "someone submitted the
    # contact form") are sent. Falls back to from_email when blank.
    notify_email: Mapped[str] = mapped_column(String(255), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class EmailTrigger(Base):
    """One row per app event that can send an email (e.g. "a user signs up").
    Subject/body live directly on the trigger -- there's no separate reusable
    template library, each trigger just is its own editable email. Body
    supports {{variable}} placeholders resolved from a per-trigger context
    dict at send time (see app.services.mailer.render_template)."""

    __tablename__ = "email_triggers"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    key: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    label: Mapped[str] = mapped_column(String(150))
    description: Mapped[str] = mapped_column(Text, default="")
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    subject: Mapped[str] = mapped_column(String(255))
    body_html: Mapped[str] = mapped_column(Text)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class EmailLogStatus(str, enum.Enum):
    SENT = "SENT"
    FAILED = "FAILED"


class EmailLog(Base):
    """Append-only record of every send attempt, written by
    app.services.mailer regardless of outcome -- the only way to see from
    the admin panel whether a trigger actually fired and delivered."""

    __tablename__ = "email_logs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    trigger_key: Mapped[str] = mapped_column(String(64), index=True)
    recipient: Mapped[str] = mapped_column(String(255))
    subject: Mapped[str] = mapped_column(String(255))
    status: Mapped[EmailLogStatus] = mapped_column(Enum(EmailLogStatus, name="email_log_status"))
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )


class AcsAuthMode(str, enum.Enum):
    MANAGED_IDENTITY = "managed_identity"
    ACCESS_KEY = "access_key"


class AcsEmailSettings(Base):
    """Single global row: Azure Communication Services Email settings made in
    admin (Email sending page). When `is_enabled` and complete it wins over
    the ACS_EMAIL_* environment variables (see
    app.services.azure_email.resolve_config). The access key is
    Fernet-encrypted (app.core.crypto) and write-only: the API only ever
    returns `key_hint` (its last 4 non-padding characters)."""

    __tablename__ = "acs_email_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # Always True; unique + check constraint so there can only ever be one row.
    singleton: Mapped[bool] = mapped_column(Boolean, default=True, unique=True)
    endpoint: Mapped[str] = mapped_column(String(255), default="")
    sender: Mapped[str] = mapped_column(String(255), default="")
    auth_mode: Mapped[str] = mapped_column(String(32), default=AcsAuthMode.MANAGED_IDENTITY.value)
    encrypted_access_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    key_hint: Mapped[str | None] = mapped_column(String(8), nullable=True)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_by_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
