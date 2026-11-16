"""The branded frame every email is sent in, matching the website: navy
header with the WebMagic logo, a white card, amber buttons, a short footer.

Email clients strip <style> blocks unevenly, so everything is inline styles
and tables. Template bodies stay simple HTML (what admins edit under Mail >
Triggers); wrap_email() styles them on the way out:
- <h1>/<h2>/<p>/<ul>/<li>/<blockquote>/<a> get the site's typography;
- <a class="btn" href="...">Label</a> becomes an amber button, and so does a
  paragraph that holds nothing but one link;
- <p class="small"> is muted fine print.
"""

import html
import re
from datetime import datetime

from app.config import get_settings

LAYOUT_MARK = "<!-- wm-email-layout -->"

NAVY = "#0b1020"
AMBER = "#fbbf24"
INK = "#0f172a"
TEXT = "#334155"
MUTED = "#64748b"
LINE = "#e2e8f0"
PAGE = "#eef2f7"
LINK = "#b45309"
FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"


def _site() -> str:
    return get_settings().frontend_base_url.rstrip("/")


def button(href: str, label: str) -> str:
    return (
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px">'
        f'<tr><td style="border-radius:10px;background:{AMBER}">'
        f'<a href="{href}" style="display:inline-block;padding:13px 24px;font-family:{FONT};font-size:15px;'
        f'font-weight:700;color:{NAVY};text-decoration:none;border-radius:10px">{label}</a>'
        "</td></tr></table>"
    )


def _looks_like_url(text: str) -> bool:
    return bool(re.match(r"^\s*(https?://|www\.)", html.unescape(text)))


def style_body(body: str) -> str:
    # Buttons first: explicit class="btn", or a paragraph holding only a link.
    body = re.sub(
        r'<a\s+[^>]*class="btn"[^>]*href="([^"]+)"[^>]*>(.*?)</a>|<a\s+[^>]*href="([^"]+)"[^>]*class="btn"[^>]*>(.*?)</a>',
        lambda m: button(m.group(1) or m.group(3), m.group(2) or m.group(4)),
        body,
        flags=re.DOTALL,
    )
    body = re.sub(
        r'<p>\s*<a\s+href="([^"]+)"\s*>(.*?)</a>\s*</p>',
        lambda m: button(m.group(1), "Open link" if _looks_like_url(m.group(2)) else m.group(2)),
        body,
        flags=re.DOTALL,
    )
    styles = {
        "h1": f"margin:0 0 16px;font-family:{FONT};font-size:24px;line-height:1.25;font-weight:800;color:{INK}",
        "h2": f"margin:24px 0 12px;font-family:{FONT};font-size:18px;line-height:1.3;font-weight:700;color:{INK}",
        "ul": f"margin:0 0 18px;padding:0 0 0 20px;color:{TEXT}",
        "ol": f"margin:0 0 18px;padding:0 0 0 20px;color:{TEXT}",
        "li": f"margin:0 0 6px;font-family:{FONT};font-size:15px;line-height:1.55;color:{TEXT}",
        "blockquote": (
            f"margin:0 0 18px;padding:12px 16px;border-left:3px solid {AMBER};background:#f8fafc;"
            f"font-family:{FONT};font-size:15px;line-height:1.6;color:{TEXT};white-space:pre-line"
        ),
        "strong": f"color:{INK}",
    }
    body = re.sub(
        r'<p class="small">',
        f'<p style="margin:0 0 12px;font-family:{FONT};font-size:13px;line-height:1.55;color:{MUTED}">',
        body,
    )
    body = re.sub(
        r"<p>",
        f'<p style="margin:0 0 16px;font-family:{FONT};font-size:15px;line-height:1.65;color:{TEXT}">',
        body,
    )
    for tag, style in styles.items():
        body = re.sub(rf"<{tag}>", f'<{tag} style="{style}">', body)
    # Plain links (buttons already have their own style attribute).
    body = re.sub(
        r'<a\s+href="([^"]+)"\s*>',
        lambda m: f'<a href="{m.group(1)}" style="color:{LINK};text-decoration:underline;word-break:break-all">',
        body,
    )
    return body


def wrap_email(body: str, *, preheader: str = "") -> str:
    """Puts a template body (or a ready-made report) into the branded frame.
    Already-wrapped HTML is returned unchanged."""
    if LAYOUT_MARK in body:
        return body
    site = _site()
    year = datetime.now().year
    pre = (
        f'<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:{PAGE}">{html.escape(preheader)}</div>'
        if preheader
        else ""
    )
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>WebMagic Informatica</title>
</head>
<body style="margin:0;padding:0;background:{PAGE}">
{LAYOUT_MARK}
{pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{PAGE}">
<tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
    <tr><td style="background:{NAVY};border-radius:16px 16px 0 0;padding:22px 28px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="vertical-align:middle;padding-right:12px">
          <a href="{site}"><img src="{site}/icons/icon-192.png" width="40" height="40" alt="WebMagic" style="display:block;border:0;border-radius:10px"></a>
        </td>
        <td style="vertical-align:middle">
          <a href="{site}" style="text-decoration:none">
            <span style="display:block;font-family:{FONT};font-size:20px;font-weight:800;color:#ffffff;line-height:1">WebMagic</span>
            <span style="display:block;font-family:{FONT};font-size:10px;font-weight:600;letter-spacing:3px;color:#94a3b8;margin-top:4px">INFORMATICA</span>
          </a>
        </td>
      </tr></table>
    </td></tr>
    <tr><td style="height:4px;background:{AMBER};line-height:4px;font-size:0">&nbsp;</td></tr>
    <tr><td style="background:#ffffff;border-radius:0 0 16px 16px;padding:32px 28px 12px">
      {style_body(body)}
    </td></tr>
    <tr><td style="padding:22px 12px 8px;text-align:center">
      <p style="margin:0 0 8px;font-family:{FONT};font-size:13px;color:{MUTED}">
        <a href="{site}/courses" style="color:{MUTED};text-decoration:underline">Courses</a> &nbsp;·&nbsp;
        <a href="{site}/student/my-courses" style="color:{MUTED};text-decoration:underline">My Learning</a> &nbsp;·&nbsp;
        <a href="{site}/contact" style="color:{MUTED};text-decoration:underline">Contact us</a>
      </p>
      <p style="margin:0;font-family:{FONT};font-size:12px;line-height:1.5;color:#94a3b8">
        WebMagic Informatica · Free, hands-on courses in Cloud, DevOps and AI<br>
        © {year} WebMagic Informatica
      </p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>"""
