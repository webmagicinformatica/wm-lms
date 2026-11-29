import uuid

from sqlalchemy import JSON, Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

# Defaults (P5-01..P5-03, owner decisions of 29 Nov). The migration seeds the
# singleton row with these; the API creates the row with them if it's missing.
DEFAULT_LEARNER_COUNT = "10K+"
DEFAULT_RATING_VALUE = "4.8"
DEFAULT_RATING_COUNT = "230+"
DEFAULT_RATING_SOURCE = "Google reviews"
DEFAULT_ALUMNI_HEADING = "Our alumni work at"
# Keys of the logo files shipped in frontend/public/marketing/logos (see
# frontend/src/components/ui/company-logos.tsx ALUMNI_COMPANY_LOGOS).
ALUMNI_LOGO_KEYS = ("aws", "microsoft", "ibm", "accenture", "jpmorgan")
DEFAULT_TESTIMONIALS_HEADING = "What learners say"
# Every course is presented under the brand, never a personal name.
BRAND_INSTRUCTOR_NAME = "WebMagic Informatica team"
DEFAULT_INSTRUCTOR_BIO = (
    "Cloud, DevOps and AI engineers who build and run production systems, "
    "and turn that experience into short, hands-on courses and labs."
)


class HomepageSettings(Base):
    """Singleton row (same pattern as CatalogSettings/SeoSettings): the trust
    claims shown across the public site (learner count, rating line, alumni
    logos, testimonials block) and the brand instructor profile shown on
    every course. One place, so the hero, footer, contact page and course
    pages can never disagree. Edited in Admin > Settings > Website & SEO >
    Homepage."""

    __tablename__ = "homepage_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)

    # "10K+" -- free text so the owner controls the exact claim.
    learner_count: Mapped[str] = mapped_column(String(40), default=DEFAULT_LEARNER_COUNT)

    show_rating: Mapped[bool] = mapped_column(Boolean, default=True)
    rating_value: Mapped[str] = mapped_column(String(10), default=DEFAULT_RATING_VALUE)
    rating_count: Mapped[str] = mapped_column(String(20), default=DEFAULT_RATING_COUNT)
    rating_source: Mapped[str] = mapped_column(String(60), default=DEFAULT_RATING_SOURCE)

    show_alumni: Mapped[bool] = mapped_column(Boolean, default=True)
    alumni_heading: Mapped[str] = mapped_column(String(120), default=DEFAULT_ALUMNI_HEADING)
    # Ordered subset of ALUMNI_LOGO_KEYS.
    alumni_logos: Mapped[list[str]] = mapped_column(JSON, default=lambda: list(ALUMNI_LOGO_KEYS))

    # Testimonials are the reviews managed in Admin > Google Reviews; these
    # settings decide whether and how they're shown (homepage + course pages).
    show_testimonials: Mapped[bool] = mapped_column(Boolean, default=True)
    testimonials_heading: Mapped[str] = mapped_column(String(120), default=DEFAULT_TESTIMONIALS_HEADING)

    # Brand instructor profile ("WebMagic Informatica team").
    instructor_bio: Mapped[str] = mapped_column(Text, default=DEFAULT_INSTRUCTOR_BIO)
    # Empty = the built-in WebMagic mark.
    instructor_logo_url: Mapped[str] = mapped_column(String(500), default="")
    # Empty = the site's YouTube channel (frontend lib/youtube.ts), counted via /yt.
    instructor_youtube_url: Mapped[str] = mapped_column(String(500), default="")
