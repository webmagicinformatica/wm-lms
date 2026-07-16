import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GoogleReview(Base):
    """A review shown in the site-wide review carousel -- either synced from
    Google (source "google", refreshed on demand via /admin/google-reviews;
    see services/google_reviews.py) or admin-authored (source "manual").
    Google's Places API only ever returns its top ~5 "most relevant" reviews
    for a place -- each sync wipes and replaces the "google" rows rather than
    accumulating an archive, since there's no way to page through the other
    225+ reviews through this API. Manual rows are never touched by a sync."""

    __tablename__ = "google_reviews"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    author_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    author_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    author_company: Mapped[str | None] = mapped_column(String(255), nullable=True)
    profile_photo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    rating: Mapped[float] = mapped_column(Numeric(2, 1))
    text: Mapped[str | None] = mapped_column(Text, nullable=True)
    relative_time_description: Mapped[str | None] = mapped_column(String(100), nullable=True)
    review_time: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fetched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    # "google" (overwritten wholesale on every sync) or "manual" (admin-authored,
    # untouched by sync -- see sync_reviews_to_db's delete filter).
    source: Mapped[str] = mapped_column(String(20), default="google", server_default="google")
