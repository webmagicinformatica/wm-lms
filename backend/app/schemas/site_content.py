from uuid import UUID

from pydantic import BaseModel


class MenuItemWrite(BaseModel):
    label: str
    href: str | None = None
    icon_key: str | None = None
    order: int = 0
    children: list["MenuItemWrite"] = []


class MenuItemRead(BaseModel):
    id: UUID
    label: str
    href: str | None
    icon_key: str | None
    order: int
    children: list["MenuItemRead"] = []

    model_config = {"from_attributes": True}


class SiteMenuUpdate(BaseModel):
    items: list[MenuItemWrite] = []


class SiteMenuRead(BaseModel):
    items: list[MenuItemRead] = []


class FooterLinkWrite(BaseModel):
    label: str
    href: str
    order: int = 0


class FooterLinkRead(BaseModel):
    id: UUID
    label: str
    href: str
    order: int

    model_config = {"from_attributes": True}


class FooterColumnWrite(BaseModel):
    title: str
    order: int = 0
    links: list[FooterLinkWrite] = []


class FooterColumnRead(BaseModel):
    id: UUID
    title: str
    order: int
    links: list[FooterLinkRead] = []

    model_config = {"from_attributes": True}


class FooterHighlight(BaseModel):
    icon_key: str | None = None
    label: str


class FooterStat(BaseModel):
    icon_key: str | None = None
    label: str
    value: str


class FooterLegalLink(BaseModel):
    label: str
    href: str


class FooterSocialLink(BaseModel):
    platform: str
    url: str


class FooterSettingsUpdate(BaseModel):
    tagline: str = ""
    copyright_text: str = ""
    highlights: list[FooterHighlight] = []
    newsletter_title: str = ""
    newsletter_description: str = ""
    stats: list[FooterStat] = []
    legal_links: list[FooterLegalLink] = []
    social_links: list[FooterSocialLink] = []
    columns: list[FooterColumnWrite] = []


class FooterSettingsRead(BaseModel):
    id: UUID
    tagline: str
    copyright_text: str
    highlights: list[FooterHighlight] = []
    newsletter_title: str
    newsletter_description: str
    stats: list[FooterStat] = []
    legal_links: list[FooterLegalLink] = []
    social_links: list[FooterSocialLink] = []
    columns: list[FooterColumnRead] = []

    model_config = {"from_attributes": True}
