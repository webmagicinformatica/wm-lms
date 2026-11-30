from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.user import Role


def _validate_phone_number(value: str) -> str:
    value = value.strip()
    digits = "".join(ch for ch in value if ch.isdigit())
    if len(digits) < 7 or len(digits) > 15:
        raise ValueError("Enter a valid phone number")
    return value


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone_number: str
    referral_code: str | None = None

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, value: str) -> str:
        return _validate_phone_number(value)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserRead(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    phone_number: str | None
    role: Role
    # False for a Google-only account -- lets the frontend's "change
    # password" form skip asking for a current password that doesn't exist.
    has_password: bool
    # True when the account can sign in with Google (Account & security tab).
    has_google: bool = False
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    # Admins/instructors only: the signed device id the browser keeps in the
    # wm_device cookie for new-device alerts (services/two_factor.py).
    device_token: str | None = None


class MfaChallenge(BaseModel):
    """First sign-in step passed; the account needs its second step
    (POST /api/auth/2fa/verify with this mfa_token and a code)."""

    mfa_required: bool = True
    mfa_token: str


class MfaVerifyRequest(BaseModel):
    mfa_token: str = Field(max_length=2000)
    code: str = Field(min_length=6, max_length=32)


class TwoFactorCodeRequest(BaseModel):
    code: str = Field(min_length=6, max_length=32)


class TwoFactorSetupStart(BaseModel):
    # Only needed when replacing an authenticator that is already set up.
    code: str | None = Field(default=None, max_length=32)


class RefreshRequest(BaseModel):
    refresh_token: str


class GoogleAuthRequest(BaseModel):
    id_token: str
    referral_code: str | None = None


class PhoneNumberUpdate(BaseModel):
    phone_number: str

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, value: str) -> str:
        return _validate_phone_number(value)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters")
        return value


class ChangePasswordRequest(BaseModel):
    # Optional: a Google-only account (password_hash is None) has no current
    # password to check, so this is only required when one is already set.
    current_password: str | None = None
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters")
        return value


class UserSelfUpdate(BaseModel):
    """PATCH /api/auth/me -- the personal details a user edits themselves.
    Email is not editable here (it is the login identity); phone has its own
    endpoint because changing it reissues tokens."""

    name: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise ValueError("Name cannot be empty")
        if len(value) > 255:
            raise ValueError("Name must be 255 characters or fewer")
        return value


class NotificationPreferences(BaseModel):
    reminders_push: bool
    reminders_email: bool
    new_courses_push: bool
    announcements_push: bool
    # Premium Career (app/services/premium_notifications.py)
    premium_tips_email: bool = True
    premium_value_alerts: bool = True
    premium_expiry_reminders: bool = True


class NotificationPreferencesUpdate(BaseModel):
    reminders_push: bool | None = None
    reminders_email: bool | None = None
    new_courses_push: bool | None = None
    announcements_push: bool | None = None
    premium_tips_email: bool | None = None
    premium_value_alerts: bool | None = None
    premium_expiry_reminders: bool | None = None
