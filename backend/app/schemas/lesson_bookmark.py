from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class LessonBookmarkUpdate(BaseModel):
    bookmarked: bool


class LessonBookmarkRead(BaseModel):
    bookmarked: bool


class BookmarkedLessonRead(BaseModel):
    """One row in the student's bookmarks dashboard -- enough to link back
    to the lesson (via its course) and show useful context without a
    second fetch."""

    lesson_id: UUID
    lesson_title: str
    course_slug: str
    course_title: str
    section_title: str | None
    duration_seconds: int | None
    bookmarked_at: datetime


class BookmarkCount(BaseModel):
    count: int
