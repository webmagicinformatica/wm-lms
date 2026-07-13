from uuid import UUID

from pydantic import BaseModel, EmailStr, field_validator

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

    model_config = {"from_attributes": True}


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class GoogleAuthRequest(BaseModel):
    id_token: str


class PhoneNumberUpdate(BaseModel):
    phone_number: str

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, value: str) -> str:
        return _validate_phone_number(value)
