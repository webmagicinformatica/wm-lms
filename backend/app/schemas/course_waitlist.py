from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class CourseWaitlistJoin(BaseModel):
    """Logged-in visitors can send an empty body: their account details are
    used. Anonymous visitors must give a name and email."""

    name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=32)


class CourseWaitlistJoinResult(BaseModel):
    joined: bool
    already_on_list: bool


class CourseWaitlistEntryRead(BaseModel):
    id: UUID
    course_id: UUID
    course_title: str
    name: str
    email: str
    phone: str | None
    created_at: datetime


class CourseWaitlistCourseCount(BaseModel):
    course_id: UUID
    course_title: str
    count: int


class CourseWaitlistPage(BaseModel):
    """One page of waitlist sign-ups, plus per-course totals across every page."""

    items: list[CourseWaitlistEntryRead]
    total: int
    page: int
    page_size: int
    by_course: list[CourseWaitlistCourseCount]
