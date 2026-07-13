from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, EmailStr, model_validator

from app.models.manual_payment import ManualPaymentMethod


class ManualPaymentCreate(BaseModel):
    course_id: UUID
    user_id: UUID | None = None
    email: EmailStr | None = None
    amount: Decimal
    method: ManualPaymentMethod
    reference_note: str | None = None

    @model_validator(mode="after")
    def _exactly_one_identifier(self) -> "ManualPaymentCreate":
        if (self.user_id is None) == (self.email is None):
            raise ValueError("Provide exactly one of user_id or email")
        return self
