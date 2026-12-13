"""Sanitising for admin rich text that public pages render as HTML
(learning path and certification descriptions).

The allowlist matches what the admin RichTextEditor (Tiptap StarterKit +
TextStyle + Color) produces, so existing descriptions keep their formatting,
plus the tables the course studio's Markdown can produce. Scripts, event
handlers, iframes, images and any other styles are removed."""

import nh3

RICH_TAGS = {
    "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "code", "pre",
    "blockquote", "ul", "ol", "li", "a", "span", "table", "thead", "tbody", "tr", "th", "td",
}
RICH_ATTRS = {
    "a": {"href", "title", "target"},
    "span": {"style"},  # text colour (Tiptap Color)
    "code": {"class"},
    "ol": {"start"},
    "th": {"style"},
    "td": {"style"},
}


def clean_rich_html(value: str | None) -> str | None:
    if value is None:
        return None
    return nh3.clean(
        value,
        tags=RICH_TAGS,
        attributes=RICH_ATTRS,
        url_schemes={"http", "https", "mailto"},
        link_rel="noopener noreferrer nofollow",
        filter_style_properties={"color", "text-align"},
        strip_comments=True,
    )
