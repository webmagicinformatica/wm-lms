from uuid import UUID

from pydantic import BaseModel

from app.schemas.course import CourseRead


class FeaturedCourseAdd(BaseModel):
    course_id: UUID
    order: int = 0


class FeaturedCourseRead(BaseModel):
    id: UUID
    course_id: UUID
    order: int
    course: CourseRead

    model_config = {"from_attributes": True}
