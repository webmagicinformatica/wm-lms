from datetime import datetime

from pydantic import BaseModel


class GmailOAuthStatusRead(BaseModel):
    connected: bool
    connected_email: str
    from_name: str = ""
    is_active: bool
    updated_at: datetime | None = None

    model_config = {"from_attributes": True}


class GmailOAuthAuthorizeUrlRead(BaseModel):
    url: str


class GmailOAuthSettingsUpdate(BaseModel):
    is_active: bool
    from_name: str = ""
