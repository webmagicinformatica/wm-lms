"""Sanitising for admin rich text that public pages render as HTML
(learning path and certification descriptions).

The allowlist matches what the admin RichTextEditor (Tiptap StarterKit +
TextStyle + Color) produces, so existing descriptions keep their formatting,
plus the tables the course studio's Markdown can produce. Scripts, event
handlers, iframes, images and any other styles are removed."""

import re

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


# Lesson bodies, lab instructions and course descriptions (P10-01). Same
# allowlist as above plus pictures, collapsible answers and video embeds from a
# few trusted players, which older hand-written lessons use. Every write goes
# through the model validators (app/models/course.py, app/models/lab.py), so
# routes, importers and scripts are all covered.
CONTENT_TAGS = RICH_TAGS | {"img", "details", "summary", "iframe"}
CONTENT_ATTRS = {
    **RICH_ATTRS,
    "img": {"src", "alt", "title", "width", "height", "style"},  # style: size and centring only (below)
    "iframe": {"src", "title", "width", "height", "allowfullscreen"},
}
# Player URLs only, matched whole: no userinfo, backslashes or other hosts can slip through.
_EMBED_SRC = re.compile(
    r"https://(?:www\.)?(?:youtube\.com|youtube-nocookie\.com)/embed/[A-Za-z0-9_-]{1,64}(?:\?[A-Za-z0-9_=&;.%-]*)?"
    r"|https://player\.vimeo\.com/video/[0-9]{1,20}(?:\?[A-Za-z0-9_=&;.%-]*)?"
)
# Text colour and alignment, plus how a picture is sized, centred and framed. No position, background or url().
CONTENT_STYLES = {
    "color", "text-align", "display", "width", "max-width", "height", "margin", "border", "border-radius",
}
_IFRAME = re.compile(r"<iframe\b([^>]*)>[\s\S]*?</iframe>", re.IGNORECASE)


def _content_attr(tag: str, attr: str, value: str) -> str | None:
    if tag == "iframe" and attr == "src" and not _EMBED_SRC.fullmatch(value):
        return None
    return value


def _drop_bad_iframes(html: str) -> str:
    # An embed whose player isn't trusted lost its src above: drop the whole frame (and anything inside it).
    return _IFRAME.sub(lambda m: m.group(0) if re.search(r"\ssrc=", m.group(1)) else "", html)


def clean_content_html(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = nh3.clean(
        value,
        tags=CONTENT_TAGS,
        attributes=CONTENT_ATTRS,
        attribute_filter=_content_attr,
        url_schemes={"http", "https", "mailto"},
        link_rel="noopener noreferrer nofollow",
        filter_style_properties=CONTENT_STYLES,
        strip_comments=True,
    )
    return _drop_bad_iframes(cleaned)
