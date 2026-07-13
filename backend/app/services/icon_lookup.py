import asyncio
import re

import requests

SIMPLE_ICONS_CDN = "https://cdn.simpleicons.org/{slug}"


def _bare_slug(name: str) -> str:
    """Simple Icons slugs are the brand name with everything but letters and
    digits stripped (e.g. "Node.js" -> "nodedotjs" is a named exception, but
    most brand names like "Figma"/"Python"/"Amazon AWS" collapse cleanly to
    lowercase-alnum), unlike our own hyphenated Tag/Tool slugs."""
    return re.sub(r"[^a-z0-9]", "", name.lower())


def _check_sync(slug: str) -> str | None:
    url = SIMPLE_ICONS_CDN.format(slug=slug)
    try:
        response = requests.head(url, timeout=3, allow_redirects=True)
    except requests.RequestException:
        return None
    return url if response.status_code == 200 else None


async def lookup_icon_url(name: str) -> str | None:
    """Best-effort auto-match against Simple Icons' public brand-icon CDN.
    Returns None (never raises) when there's no match or the lookup fails --
    callers treat that as "no icon yet", fillable later via the admin Tools
    page's manual icon upload."""
    slug = _bare_slug(name)
    if not slug:
        return None
    return await asyncio.to_thread(_check_sync, slug)
