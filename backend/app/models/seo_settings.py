import uuid

from sqlalchemy import Boolean, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

DEFAULT_ROBOTS_TXT = (
    "User-agent: *\n"
    "Allow: /\n"
    "Disallow: /admin\n"
    "Disallow: /api\n"
)
# Note: private/login-walled app routes (student, instructor, cart,
# complete-profile, reset-password, jobs, certificates/verify, ...) are
# intentionally NOT blocked here -- they carry a `noindex` meta tag instead
# (see each route's `generateMetadata`/layout in the frontend). Google's own
# guidance is not to combine the two: a robots.txt Disallow stops crawlers
# from ever fetching the page, so they'd never see the noindex tag, and a
# URL can still surface in search results (with no title/snippet) if it's
# linked from elsewhere. `noindex` alone is the correct tool for "don't show
# this in search results" on a page that is otherwise reachable.



class SeoSettings(Base):
    """Singleton row (same pattern as FooterSettings) holding SEO/marketing
    config: the raw robots.txt body, which content types the auto-generated
    sitemap.xml includes, and raw script snippets (Google Analytics, SEMrush
    verification, etc.) injected into every page's <head>."""

    __tablename__ = "seo_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    robots_txt: Mapped[str] = mapped_column(Text, default=DEFAULT_ROBOTS_TXT)

    sitemap_include_courses: Mapped[bool] = mapped_column(Boolean, default=True)
    sitemap_include_classrooms: Mapped[bool] = mapped_column(Boolean, default=True)
    sitemap_include_learning_paths: Mapped[bool] = mapped_column(Boolean, default=True)
    sitemap_include_certifications: Mapped[bool] = mapped_column(Boolean, default=True)
    sitemap_include_blog: Mapped[bool] = mapped_column(Boolean, default=True)

    # Raw HTML/script snippets (e.g. GA/GTM tag, SEMrush or Google Search
    # Console verification meta tag) rendered verbatim into <head> on every
    # page -- admin-owned free text, same shortcut FooterSettings.highlights
    # takes for small admin-curated blobs that don't need their own schema.
    head_scripts: Mapped[str] = mapped_column(Text, default="")
