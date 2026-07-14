from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.schemas.taxonomy import TagRead


class StudentProfileUpdate(BaseModel):
    avatar_url: str | None = None
    headline: str | None = None
    resume_url: str | None = None
    resume_file_name: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    skill_names: list[str] | None = None


class StudentProfileRead(BaseModel):
    id: UUID
    avatar_url: str | None
    headline: str | None
    resume_url: str | None
    resume_file_name: str | None
    linkedin_url: str | None
    portfolio_url: str | None
    skills: list[TagRead]
    updated_at: datetime

    model_config = {"from_attributes": True}


class StudentProfileAdminRead(StudentProfileRead):
    user_id: UUID
    student_name: str
    student_email: str
    has_premium_access: bool
