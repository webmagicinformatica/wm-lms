"""Turns the model's Markdown into the safe HTML that lesson bodies hold.

Lesson bodies are rendered as HTML for learners, so model output is never
stored as-is: Markdown is rendered with raw HTML switched off (any tags in the
text, code examples included, come out escaped), then cleaned again with an
allowlist as a second guard."""

import re
from html import unescape

import nh3
from markdown_it import MarkdownIt

_md = MarkdownIt("commonmark", {"html": False, "linkify": False, "typographer": False}).enable("table")

_TAGS = {
    "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "em", "code", "pre", "blockquote",
    "ul", "ol", "li", "a", "table", "thead", "tbody", "tr", "th", "td",
}
_ATTRS = {"a": {"href", "title"}, "code": {"class"}, "ol": {"start"}, "th": {"style"}, "td": {"style"}}


def markdown_to_html(source: str) -> str:
    html = _md.render(source or "")
    return nh3.clean(
        html,
        tags=_TAGS,
        attributes=_ATTRS,
        url_schemes={"http", "https", "mailto"},
        link_rel="noopener noreferrer nofollow",
        filter_style_properties={"text-align"},
    )


_BREAKS = re.compile(r"</(?:p|div|h[1-6]|li|pre|blockquote|tr|table|ul|ol)\s*>|<br\s*/?>", re.IGNORECASE)
_LIST_ITEM = re.compile(r"<li\b[^>]*>", re.IGNORECASE)


def html_to_text(source: str | None, max_words: int | None = None) -> str:
    """A lesson body as plain text (tags stripped, line breaks kept between
    blocks), optionally cut to about `max_words` words. Used as AI context
    and to tell whether a lesson is still empty."""
    text = _BREAKS.sub("\n", source or "")
    text = _LIST_ITEM.sub("- ", text)
    text = unescape(nh3.clean(text, tags=set()))
    lines = [" ".join(line.split()) for line in text.splitlines()]
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    if max_words:
        words = list(re.finditer(r"\S+", text))
        if len(words) > max_words:
            text = text[: words[max_words - 1].end()] + " …"
    return text
