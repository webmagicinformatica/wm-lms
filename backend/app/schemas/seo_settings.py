from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class SeoSettingsUpdate(BaseModel):
    robots_txt: str = ""
    sitemap_include_courses: bool = True
    sitemap_include_classrooms: bool = True
    sitemap_include_learning_paths: bool = True
    sitemap_include_certifications: bool = True
    sitemap_include_blog: bool = True
    head_scripts: str = ""


class SeoSettingsRead(SeoSettingsUpdate):
    id: UUID

    model_config = {"from_attributes": True}


class SitemapEntry(BaseModel):
    loc: str
    lastmod: datetime | None = None


class SitemapUrls(BaseModel):
    entries: list[SitemapEntry] = []
