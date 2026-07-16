from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class AppErrorLogRead(BaseModel):
    id: UUID
    source: str
    method: str
    path: str
    error_type: str
    message: str
    traceback: str
    created_at: datetime

    model_config = {"from_attributes": True}
