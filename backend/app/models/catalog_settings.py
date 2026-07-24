import uuid

from sqlalchemy import Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

DEFAULT_COURSES_PAGE_SIZE = 12


class CatalogSettings(Base):
    """Singleton row (same pattern as SeoSettings/FooterSettings) holding
    admin-configurable display settings for the public course catalog."""

    __tablename__ = "catalog_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    courses_page_size: Mapped[int] = mapped_column(Integer, default=DEFAULT_COURSES_PAGE_SIZE)
