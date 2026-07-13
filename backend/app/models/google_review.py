import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GoogleReview(Base):
    """A snapshot of one Google review, refreshed monthly by the background
    sync job (see services/google_reviews.py). Google's Places API only ever
    returns its top ~5 "most relevant" reviews for a place -- each sync wipes
    and replaces this table rather than accumulating an archive, since
    there's no way to page through the other 225+ reviews through this API."""

    __tablename__ = "google_reviews"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    author_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    profile_photo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    rating: Mapped[float] = mapped_column(Numeric(2, 1))
    text: Mapped[str | None] = mapped_column(Text, nullable=True)
    relative_time_description: Mapped[str | None] = mapped_column(String(100), nullable=True)
    review_time: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fetched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
