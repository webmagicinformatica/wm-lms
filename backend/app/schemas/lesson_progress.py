from pydantic import BaseModel

from app.schemas.certificate import CertificateRead
from app.schemas.milestone import MilestoneStudentRead


class LessonProgressUpdate(BaseModel):
    completed: bool


class LessonProgressRead(BaseModel):
    completed: bool
    certificates_issued: list[CertificateRead] = []
    milestones_awarded: list[MilestoneStudentRead] = []
