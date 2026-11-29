import uuid
from datetime import date

from sqlalchemy import Date, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class YouTubeClick(Base):
    """Clicks on the 'Subscribe on YouTube' prompts, counted per day and
    placement (dashboard, lesson, certificate, footer...). No personal data."""

    __tablename__ = "youtube_clicks"
    __table_args__ = (UniqueConstraint("day", "placement", name="uq_youtube_click_day_placement"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    day: Mapped[date] = mapped_column(Date, index=True)
    placement: Mapped[str] = mapped_column(String(32))
    count: Mapped[int] = mapped_column(Integer, default=0)
