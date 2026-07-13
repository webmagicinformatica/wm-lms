import uuid

from sqlalchemy import ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class MenuItem(Base):
    """Header nav item, admin-managed. Top-level rows (parent_id is null)
    render as links or, if they have children, as a dropdown -- replaces the
    previously hardcoded NAV_ITEMS/LEARN_ITEMS in site-nav.tsx. Only one level
    of nesting is supported, matching the "Learn" dropdown it replaces."""

    __tablename__ = "menu_items"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("menu_items.id"), nullable=True
    )
    label: Mapped[str] = mapped_column(String(100))
    href: Mapped[str | None] = mapped_column(String(255), nullable=True)
    icon_key: Mapped[str | None] = mapped_column(String(50), nullable=True)
    order: Mapped[int] = mapped_column(Integer, default=0)

    children: Mapped[list["MenuItem"]] = relationship(
        back_populates="parent", cascade="all, delete-orphan", order_by="MenuItem.order"
    )
    parent: Mapped["MenuItem | None"] = relationship(remote_side=[id], back_populates="children")


class FooterSettings(Base):
    """Singleton row (same pattern as SmtpSettings) holding footer copy;
    columns/links are wholesale-replaced on save, same shortcut LeadForm
    takes for its fields -- footers are small and admin-curated."""

    __tablename__ = "footer_settings"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    tagline: Mapped[str] = mapped_column(String(255), default="")
    copyright_text: Mapped[str] = mapped_column(String(255), default="")

    # Small, fixed-shape config lists -- stored as JSON rather than their own
    # tables (same shortcut as Course.highlights/prerequisites/etc.) since
    # they're always wholesale-replaced on save and never queried on their
    # own. Each dict shape is enforced by the Pydantic schemas, not here.
    # highlights: [{icon_key, label}] -- the 3 feature badges under the tagline.
    highlights: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # stats: [{icon_key, label, value}] -- the trust-signal stat bar.
    stats: Mapped[list[dict]] = mapped_column(JSON, default=list)
    # legal_links / social_links: [{label, href}] / [{platform, url}] in the bottom bar.
    legal_links: Mapped[list[dict]] = mapped_column(JSON, default=list)
    social_links: Mapped[list[dict]] = mapped_column(JSON, default=list)

    newsletter_title: Mapped[str] = mapped_column(String(100), default="")
    newsletter_description: Mapped[str] = mapped_column(String(500), default="")

    columns: Mapped[list["FooterColumn"]] = relationship(
        back_populates="settings", cascade="all, delete-orphan", order_by="FooterColumn.order"
    )


class FooterColumn(Base):
    __tablename__ = "footer_columns"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    settings_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("footer_settings.id"))
    title: Mapped[str] = mapped_column(String(100))
    order: Mapped[int] = mapped_column(Integer, default=0)

    settings: Mapped[FooterSettings] = relationship(back_populates="columns")
    links: Mapped[list["FooterLink"]] = relationship(
        back_populates="column", cascade="all, delete-orphan", order_by="FooterLink.order"
    )


class FooterLink(Base):
    __tablename__ = "footer_links"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    column_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("footer_columns.id"))
    label: Mapped[str] = mapped_column(String(100))
    href: Mapped[str] = mapped_column(String(255))
    order: Mapped[int] = mapped_column(Integer, default=0)

    column: Mapped[FooterColumn] = relationship(back_populates="links")
