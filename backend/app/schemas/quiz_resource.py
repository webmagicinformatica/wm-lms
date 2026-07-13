from uuid import UUID

from pydantic import BaseModel

from app.models.course import LessonResourceType

# QuizResource is authored for exactly one Quiz (same shape/purpose as
# LessonResource, just scoped to a Quiz instead) -- creating one directly
# attaches it to its parent quiz.


class QuizResourceCreate(BaseModel):
    title: str
    type: LessonResourceType
    url: str
    order: int = 0


class QuizResourceUpdate(BaseModel):
    title: str | None = None
    type: LessonResourceType | None = None
    url: str | None = None
    order: int | None = None


class QuizResourceRead(BaseModel):
    id: UUID
    quiz_id: UUID
    title: str
    type: LessonResourceType
    url: str
    order: int

    model_config = {"from_attributes": True}
