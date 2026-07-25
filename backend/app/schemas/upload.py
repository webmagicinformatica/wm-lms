from datetime import datetime
from typing import Literal

from pydantic import BaseModel

UploadKind = Literal[
    "THUMBNAIL",
    "LAB_FILE",
    "REFERENCE_DOC",
    "CV",
    "AVATAR",
    "LESSON_RESOURCE",
    "TOOL_ICON",
    "CLASSROOM_BROCHURE",
    "TESTIMONIAL_PHOTO",
    "MILESTONE_ICON",
    "ACHIEVEMENT_ICON",
    "JOB_LOGO",
]


class UploadRequest(BaseModel):
    file_name: str
    content_type: str
    kind: UploadKind


class UploadResponse(BaseModel):
    upload_url: str
    blob_url: str
    expires_at: datetime
