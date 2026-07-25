from pydantic import BaseModel


class SavedJobUpdate(BaseModel):
    saved: bool


class SavedJobRead(BaseModel):
    saved: bool
