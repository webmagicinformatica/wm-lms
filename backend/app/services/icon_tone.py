"""Measure whether a tool logo reads on the site's light and dark cards (UI-02).

Each logo is rendered once (SVG via resvg, bitmaps via Pillow), its pixels are
composited on the light card colour and on the dark one, and the share of the
logo that has at least MIN_CONTRAST against each background decides its tone:

- ``dark``: readable only on light backgrounds (black GitHub mark, Anthropic):
  the frontend flips it in the dark theme.
- ``light``: readable only on dark backgrounds (white or pale-yellow marks):
  flipped in the light theme and on always-white tiles.
- ``ok``: readable on both, or a logo that fills its own square (an avatar with
  its own background): never touched.

The tone is stored with the URL it was measured for (``Tool.icon_tone_url``), so
any change of ``icon_url`` -- admin page, content scripts, raw SQL -- is picked
up by ``classify_pending_tools`` (run on save and by a background sweep).
"""

from __future__ import annotations

import asyncio
import io
import ipaddress
import logging
import re
import socket
import time
from typing import Literal
from urllib.parse import urljoin, urlsplit

import requests
from PIL import Image
from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.taxonomy import Tool

logger = logging.getLogger(__name__)

IconTone = Literal["dark", "light", "ok"]

# Card colours from frontend/src/app/globals.css (--surface in each theme).
LIGHT_BG = (0xFF, 0xFF, 0xFF)
DARK_BG = (0x13, 0x1B, 0x2E)

# A pixel "reads" on a background when it has at least this contrast with it.
# 1.8:1 is deliberately gentle: brand colours like Docker blue, Kubernetes blue
# or Git orange pass on both themes and stay untouched; near-invisible marks
# (black GitHub on the dark card, pale-yellow Tux on white) fail.
MIN_CONTRAST = 1.8
# Tone thresholds on the share of the logo (alpha-weighted) that still reads on
# a background, i.e. doesn't melt into it (see _melted_share).
# Official logo files are drawn for white pages, so pale parts (Azure's light
# cyan, white highlights) are normal there: a logo is flipped in the light
# theme only when nearly all of it melts away (Tux yellow), and in the dark
# theme when most of it does (black GitHub, the black ring of Codespaces).
# Tuned on the 65 live logos (24 Dec): nearest misses 0.46 on light (Azure
# Cosmos DB, kept) and 0.39 on dark (Codespaces, flipped).
POOR_ON_DARK = 0.45
POOR_ON_LIGHT = 0.3
GOOD_SHARE = 0.8  # above this it reads well on the other background
# A logo covering this share of its square has its own background (an avatar
# or a tile): it reads on any page colour.
SELF_CONTAINED_COVERAGE = 0.9

RENDER_SIZE = 64
MAX_BYTES = 2 * 1024 * 1024
FETCH_TIMEOUT_SECONDS = 8


def _channel(v: float) -> float:
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def relative_luminance(rgb: tuple[float, float, float]) -> float:
    r, g, b = rgb
    return 0.2126 * _channel(r) + 0.7152 * _channel(g) + 0.0722 * _channel(b)


def contrast_ratio(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    la, lb = relative_luminance(a), relative_luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def _looks_like_svg(data: bytes, content_type: str) -> bool:
    if "svg" in content_type.lower():
        return True
    head = data[:1024].lstrip().lower()
    return head.startswith(b"<?xml") or head.startswith(b"<svg") or b"<svg" in head


# resvg never fetches over the network, but it does read local files named by
# <image>/<feImage> hrefs, and entity declarations can blow up memory. Official
# logos are plain vector paths, so an SVG with any of these is not rendered at
# all (left "ok"). Matches prefixed names too (<s:image>, <svg:feImage>).
_UNSAFE_SVG = re.compile(rb"<\s*(?:[\w.-]+:)?(?:image|feimage)\b|<!entity", re.IGNORECASE)
# Bitmaps are decoded in the API process: refuse anything larger than this
# before decoding (a tiny PNG can declare 13000x13000 pixels, about 2 GB).
MAX_BITMAP_PIXELS = 4096 * 4096


class UnsafeLogo(ValueError):
    pass


def _render(data: bytes, content_type: str) -> Image.Image:
    if _looks_like_svg(data, content_type):
        if _UNSAFE_SVG.search(data):
            raise UnsafeLogo("svg references images or declares entities")
        import resvg_py  # imported lazily: only needed when a logo is measured

        data = bytes(resvg_py.svg_to_bytes(svg_string=data.decode("utf-8", "replace"), width=RENDER_SIZE, height=RENDER_SIZE))
    image = Image.open(io.BytesIO(data))
    width, height = image.size
    if width * height > MAX_BITMAP_PIXELS:
        raise UnsafeLogo(f"bitmap too large: {width}x{height}")
    image.draft("RGBA", (RENDER_SIZE, RENDER_SIZE))  # JPEG: decode at a reduced size
    image.load()
    image = image.convert("RGBA")
    image.thumbnail((RENDER_SIZE, RENDER_SIZE))
    return image


def _melted_share(pixels: list[tuple[int, int, int, int]], width: int, height: int, bg: tuple[int, int, int]) -> float:
    """Share of the logo's ink (alpha-weighted) that melts into ``bg``: pixels
    with under MIN_CONTRAST against it that are connected to the open page
    around the logo. A white fill enclosed by a blue ring (Azure Key Vault)
    does not melt: the ring draws its shape. A black silhouette on the dark
    card (GitHub) does."""
    blends = [False] * len(pixels)
    ink = 0.0
    for i, (r, g, b, a) in enumerate(pixels):
        w = a / 255
        if a >= 26:  # under 10% opacity: anti-aliasing fringe or empty
            ink += w
        composite = (w * r + (1 - w) * bg[0], w * g + (1 - w) * bg[1], w * b + (1 - w) * bg[2])
        blends[i] = contrast_ratio(composite, bg) < MIN_CONTRAST
    if ink == 0:
        return 0.0
    # Flood from the border through every pixel that blends with the page.
    reached = [False] * len(pixels)
    stack = [
        i
        for i in {*range(width), *range((height - 1) * width, height * width), *range(0, height * width, width),
                  *range(width - 1, height * width, width)}
        if blends[i]
    ]
    for i in stack:
        reached[i] = True
    while stack:
        i = stack.pop()
        x, y = i % width, i // width
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < width and 0 <= ny < height:
                j = ny * width + nx
                if blends[j] and not reached[j]:
                    reached[j] = True
                    stack.append(j)
    melted = sum(a / 255 for (_, _, _, a), hit in zip(pixels, reached) if hit and a >= 26)
    return melted / ink


def tone_from_image(image: Image.Image) -> IconTone:
    """The tone of an already-rendered logo (pure; unit-tested)."""
    image = image.convert("RGBA")
    width, height = image.size
    pixels = list(image.get_flattened_data())
    if not pixels:
        return "ok"
    ink = sum(a / 255 for (_, _, _, a) in pixels if a >= 26)
    if ink == 0 or ink / len(pixels) >= SELF_CONTAINED_COVERAGE:
        return "ok"
    on_light = 1 - _melted_share(pixels, width, height, LIGHT_BG)
    on_dark = 1 - _melted_share(pixels, width, height, DARK_BG)
    if on_dark < POOR_ON_DARK and on_light >= GOOD_SHARE:
        return "dark"
    if on_light < POOR_ON_LIGHT and on_dark >= GOOD_SHARE:
        return "light"
    return "ok"


def classify_icon_bytes(data: bytes, content_type: str = "") -> IconTone:
    """Tone of a logo file. Files that can't be decoded are ``ok`` (left as is)."""
    try:
        return tone_from_image(_render(data, content_type))
    except Exception:  # noqa: BLE001 -- a broken logo must never break a save
        logger.info("icon tone: could not decode logo, leaving it untouched", exc_info=True)
        return "ok"


MAX_REDIRECTS = 3


def _public_https(url: str) -> bool:
    """https only, and the host must resolve to public addresses only (no
    metadata endpoint, loopback or private network)."""
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.hostname:
        return False
    try:
        infos = socket.getaddrinfo(parts.hostname, parts.port or 443, proto=socket.IPPROTO_TCP)
    except OSError:
        return False
    for info in infos:
        address = ipaddress.ip_address(info[4][0].split("%")[0])
        if not address.is_global:
            return False
    return bool(infos)


def _fetch_sync(url: str, timeout: float = FETCH_TIMEOUT_SECONDS) -> tuple[bytes, str] | None:
    deadline = time.monotonic() + timeout
    try:
        for _ in range(MAX_REDIRECTS + 1):
            if not _public_https(url):
                return None
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                return None
            with requests.get(url, timeout=remaining, stream=True, allow_redirects=False) as response:
                if response.is_redirect and response.headers.get("location"):
                    url = urljoin(url, response.headers["location"])
                    continue
                if response.status_code != 200:
                    return None
                chunks: list[bytes] = []
                size = 0
                for chunk in response.iter_content(64 * 1024):
                    size += len(chunk)
                    if size > MAX_BYTES or time.monotonic() > deadline:
                        return None
                    chunks.append(chunk)
                return b"".join(chunks), response.headers.get("content-type", "")
        return None
    except requests.RequestException:
        return None


async def classify_icon_url(url: str, timeout: float = FETCH_TIMEOUT_SECONDS) -> IconTone | None:
    """Tone of the logo at ``url``, or None when it can't be fetched right now
    (the sweep tries again later)."""
    fetched = await asyncio.to_thread(_fetch_sync, url, timeout)
    if fetched is None:
        return None
    data, content_type = fetched
    return await asyncio.to_thread(classify_icon_bytes, data, content_type)


# Inside a request (admin save, course save) keep the wait short; a logo that
# isn't measured in time is picked up by the background sweep.
INLINE_TIMEOUT_SECONDS = 3


async def classify_tool(tool: Tool, timeout: float = INLINE_TIMEOUT_SECONDS) -> bool:
    """Measure one tool's logo if its stored tone is missing or stale. Returns
    True when the row changed (the caller commits)."""
    if not tool.icon_url:
        if tool.icon_tone is not None or tool.icon_tone_url is not None:
            tool.icon_tone = None
            tool.icon_tone_url = None
            return True
        return False
    if tool.icon_tone_url == tool.icon_url and tool.icon_tone:
        return False
    tone = await classify_icon_url(tool.icon_url, timeout)
    if tone is None:
        return False
    tool.icon_tone = tone
    tool.icon_tone_url = tool.icon_url
    return True


async def classify_pending_tools(db: AsyncSession, limit: int = 50) -> int:
    """Measure every tool whose logo has no tone yet, or changed since it was
    measured. Returns how many rows were updated.

    The rows are read, the transaction is closed, the logos are fetched with
    no transaction open, and each tone is written only if the tool still has
    the logo that was measured (an admin may have changed it meanwhile)."""
    rows = (
        await db.execute(
            select(Tool.id, Tool.icon_url)
            .where(
                Tool.icon_url.is_not(None),
                or_(Tool.icon_tone_url.is_(None), Tool.icon_tone_url != Tool.icon_url),
            )
            # Random order so a few logos that can't be fetched never starve the rest.
            .order_by(func.random())
            .limit(limit)
        )
    ).all()
    await db.rollback()  # nothing written: just end the read transaction
    changed = 0
    for tool_id, url in rows:
        tone = await classify_icon_url(url)
        if tone is None:
            continue
        result = await db.execute(
            update(Tool)
            .where(Tool.id == tool_id, Tool.icon_url == url)
            .values(icon_tone=tone, icon_tone_url=url)
        )
        await db.commit()
        changed += result.rowcount or 0
    return changed
