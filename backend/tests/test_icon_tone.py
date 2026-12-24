"""UI-02: tool logo tone classifier (no network, no database)."""

import asyncio
import uuid

from PIL import Image

from app.models.taxonomy import Tool, ToolKind
from app.schemas.taxonomy import ToolRead
from app.services import icon_tone
from app.services.icon_tone import classify_icon_bytes, contrast_ratio, tone_from_image


def _svg(fill: str, body: str | None = None) -> bytes:
    shape = body or f'<circle cx="12" cy="12" r="8" fill="{fill}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">{shape}</svg>'.encode()


def _mark(rgba: tuple[int, int, int, int], coverage_px: int = 24) -> Image.Image:
    """A transparent 64px square with a centred block of one colour."""
    image = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    start = (64 - coverage_px) // 2
    for x in range(start, start + coverage_px):
        for y in range(start, start + coverage_px):
            image.putpixel((x, y), rgba)
    return image


def test_contrast_ratio_matches_wcag_extremes():
    assert round(contrast_ratio((0, 0, 0), (255, 255, 255)), 1) == 21.0
    assert contrast_ratio((10, 10, 10), (10, 10, 10)) == 1.0


def test_black_mark_is_dark():
    # GitHub, Anthropic, Vercel: black on transparent.
    assert tone_from_image(_mark((24, 23, 23, 255))) == "dark"
    assert classify_icon_bytes(_svg("#181717")) == "dark"


def test_svg_without_fill_defaults_to_black_and_is_dark():
    assert classify_icon_bytes(_svg("", '<path d="M4 4h16v16H4z"/>'), "image/svg+xml") == "dark"


def test_white_and_pale_yellow_marks_are_light():
    assert tone_from_image(_mark((255, 255, 255, 255))) == "light"
    # Simple Icons' Linux Tux (#FCC624) all but disappears on white.
    assert classify_icon_bytes(_svg("#FCC624")) == "light"


def test_brand_colours_that_read_on_both_are_ok():
    for colour in ("#2496ED", "#326CE5", "#F05032", "#844FBA", "#0078D4"):  # Docker, k8s, Git, Terraform, Azure
        assert classify_icon_bytes(_svg(colour)) == "ok", colour


def test_two_tone_logo_with_light_and_dark_parts_is_ok():
    body = '<rect x="2" y="2" width="10" height="20" fill="#000"/><rect x="12" y="2" width="10" height="20" fill="#fff"/>'
    assert classify_icon_bytes(_svg("", body)) == "ok"


def test_logo_with_its_own_background_is_ok():
    # An avatar: black square filling the frame with a white mark (OpenAI on GitHub).
    image = Image.new("RGBA", (64, 64), (0, 0, 0, 255))
    for x in range(20, 44):
        for y in range(20, 44):
            image.putpixel((x, y), (255, 255, 255, 255))
    assert tone_from_image(image) == "ok"


def test_png_bytes_and_broken_files():
    import io

    buf = io.BytesIO()
    _mark((0, 0, 0, 255)).save(buf, format="PNG")
    assert classify_icon_bytes(buf.getvalue(), "image/png") == "dark"
    assert classify_icon_bytes(b"not an image", "image/png") == "ok"
    assert tone_from_image(Image.new("RGBA", (8, 8), (0, 0, 0, 0))) == "ok"


def test_svgs_that_reference_files_or_declare_entities_are_not_rendered():
    # Would be "dark" if rendered; refused instead, so left untouched ("ok").
    circle = '<circle cx="12" cy="12" r="8" fill="#000"/>'
    for extra in (
        '<image href="/etc/hostname" width="24" height="24"/>',
        '<s:image xmlns:s="http://www.w3.org/2000/svg" href="/x.png"/>',
        '<image class="a>b" href="/x.png"/>',
        '<filter id="f"><feImage href="/x.png"/></filter>',
    ):
        assert classify_icon_bytes(_svg("", extra + circle)) == "ok", extra
    entity = b'<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY a "aaaa">]>' + _svg("", circle)
    assert classify_icon_bytes(entity) == "ok"
    assert classify_icon_bytes(_svg("", circle)) == "dark"


def test_huge_bitmap_is_refused_before_decoding():
    import io

    buf = io.BytesIO()
    Image.new("1", (5000, 5000)).save(buf, format="PNG")  # tiny file, 25M pixels
    assert len(buf.getvalue()) < 100_000
    assert classify_icon_bytes(buf.getvalue(), "image/png") == "ok"


def test_classify_tool_records_tone_for_the_url_and_reclassifies_on_change(monkeypatch):
    calls: list[str] = []

    async def fake(url: str, *args):
        calls.append(url)
        return "dark" if "github" in url else "ok"

    monkeypatch.setattr(icon_tone, "classify_icon_url", fake)
    tool = Tool(
        id=uuid.uuid4(), name="GitHub", slug="github", kind=ToolKind.TOOL, icon_url="https://cdn.example/github.svg"
    )

    assert asyncio.run(icon_tone.classify_tool(tool)) is True
    assert (tool.icon_tone, tool.icon_tone_url, tool.current_icon_tone) == ("dark", tool.icon_url, "dark")
    # Same URL: not measured again.
    assert asyncio.run(icon_tone.classify_tool(tool)) is False
    assert len(calls) == 1

    # New logo: the old tone is stale (not served) until it is measured.
    tool.icon_url = "https://cdn.example/docker.svg"
    assert tool.current_icon_tone is None
    assert ToolRead.model_validate(tool).icon_tone is None
    assert asyncio.run(icon_tone.classify_tool(tool)) is True
    assert ToolRead.model_validate(tool).icon_tone == "ok"

    # Logo removed: tone cleared.
    tool.icon_url = None
    assert asyncio.run(icon_tone.classify_tool(tool)) is True
    assert tool.icon_tone is None and tool.icon_tone_url is None


def test_classify_tool_leaves_row_alone_when_fetch_fails(monkeypatch):
    async def unreachable(url: str, *args):
        return None

    monkeypatch.setattr(icon_tone, "classify_icon_url", unreachable)
    tool = Tool(name="X", slug="x", kind=ToolKind.TOOL, icon_url="https://cdn.example/x.svg")
    assert asyncio.run(icon_tone.classify_tool(tool)) is False
    assert tool.icon_tone is None


def test_fetch_refuses_non_https_and_private_hosts():
    assert icon_tone._fetch_sync("http://example.com/x.svg") is None
    assert icon_tone._fetch_sync("file:///etc/passwd") is None
    for url in ("https://127.0.0.1/x.svg", "https://169.254.169.254/latest", "https://10.0.0.5/x.png", "https://localhost/x"):
        assert icon_tone._public_https(url) is False, url
        assert icon_tone._fetch_sync(url) is None


def test_white_fill_inside_a_coloured_ring_is_ok():
    # Azure Key Vault: a white disc drawn by a blue ring reads on white; only
    # pale parts that touch the open page count as lost.
    body = '<circle cx="12" cy="12" r="10" fill="#0078D4"/><circle cx="12" cy="12" r="7" fill="#fff"/>'
    assert classify_icon_bytes(_svg("", body)) == "ok"


def test_mostly_black_logo_with_a_coloured_part_is_dark():
    # GitHub Codespaces: a black ring (most of the mark) with a blue badge.
    body = '<circle cx="10" cy="10" r="9" fill="#24292f"/><rect x="14" y="14" width="8" height="8" fill="#0078D4"/>'
    assert classify_icon_bytes(_svg("", body)) == "dark"


def test_pale_parts_of_a_colour_logo_do_not_flip_it_on_white():
    # Azure Cosmos DB-like: half pale cyan, half mid blue. Official files are drawn for white pages.
    body = '<rect x="2" y="2" width="10" height="20" fill="#9CEBFF"/><rect x="12" y="2" width="10" height="20" fill="#0078D4"/>'
    assert classify_icon_bytes(_svg("", body)) == "ok"
