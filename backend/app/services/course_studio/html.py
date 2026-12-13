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


_BREAKS = re.compile(r"</(?:p|div|h[1-6]|li|blockquote|tr|table|ul|ol)\s*>|<br\s*/?>", re.IGNORECASE)
_LIST_ITEM = re.compile(r"<li\b[^>]*>", re.IGNORECASE)
_PRE_OPEN = re.compile(r"<pre\b[^>]*>", re.IGNORECASE)
_PRE_CLOSE = re.compile(r"</pre\s*>", re.IGNORECASE)
_LINK = re.compile(r"<a\b[^>]*?\bhref\s*=\s*([\"'])(.*?)\1[^>]*>(.*?)</a\s*>", re.IGNORECASE | re.DOTALL)
# Things a plain-text view can't carry: pictures, video, embeds.
_MEDIA = re.compile(r"<(?:img|iframe|video|audio|embed|object|source|picture|svg|canvas)\b", re.IGNORECASE)
# Content even without much text: the media above, code blocks and tables.
_CONTENT_TAGS = re.compile(r"<(?:img|iframe|video|audio|embed|object|source|picture|svg|canvas|pre|table)\b", re.IGNORECASE)


def has_media(source: str | None) -> bool:
    """Images, video or embeds, which Improve (text in, Markdown out) would lose."""
    return bool(_MEDIA.search(source or ""))


def has_content_tags(source: str | None) -> bool:
    return bool(_CONTENT_TAGS.search(source or ""))


def _link(m: re.Match) -> str:
    label = re.sub(r"<[^>]+>", "", m.group(3)).strip()
    url = m.group(2).strip()
    return f"[{label or url}]({url})" if url else label


def word_count(text: str) -> int:
    return len(text.split())


def html_to_text(source: str | None, max_words: int | None = None) -> str:
    """A lesson body as plain text (tags stripped, line breaks kept between
    blocks, links as [text](url), code blocks fenced with ```), optionally
    cut to about `max_words` words. Used as AI context and to tell whether a
    lesson is still empty."""
    text = _LINK.sub(_link, source or "")
    text = _PRE_OPEN.sub("\n```\n", text)
    text = _PRE_CLOSE.sub("\n```\n", text)
    text = _BREAKS.sub("\n", text)
    text = _LIST_ITEM.sub("- ", text)
    text = unescape(nh3.clean(text, tags=set()))
    lines, in_code = [], False
    for line in text.splitlines():
        if line.strip() == "```":
            in_code = not in_code
            lines.append("```")
        else:
            # Code keeps its indentation; prose is tidied.
            lines.append(line.rstrip() if in_code else " ".join(line.split()))
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    if max_words:
        words = list(re.finditer(r"\S+", text))
        if len(words) > max_words:
            text = text[: words[max_words - 1].end()] + " …"
    return text
