from datetime import datetime

from pydantic import BaseModel, Field

from app.models.lesson_note import LESSON_NOTE_MAX_CHARS


class LessonNoteUpdate(BaseModel):
    body: str = Field(max_length=LESSON_NOTE_MAX_CHARS)


class LessonNoteRead(BaseModel):
    body: str
    updated_at: datetime | None
