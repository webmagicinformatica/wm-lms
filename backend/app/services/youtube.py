import re
from typing import Annotated
from urllib.parse import parse_qs, urlparse

import requests
from pydantic import BeforeValidator

from app.config import get_settings

_ISO8601_DURATION_RE = re.compile(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?")


def extract_youtube_video_id(url: str) -> str | None:
    """Pulls the 11-char video ID out of the handful of URL shapes YouTube
    hands out (watch?v=, youtu.be/, /embed/, /shorts/). Returns None for
    anything else rather than raising -- callers treat "can't identify" the
    same as "not a YouTube video"."""
    try:
        parsed = urlparse(url)
    except ValueError:
        return None

    host = parsed.hostname or ""
    if "youtu.be" in host:
        video_id = parsed.path.lstrip("/")
    elif "youtube.com" in host:
        if parsed.path == "/watch":
            video_id = parse_qs(parsed.query).get("v", [""])[0]
        elif parsed.path.startswith(("/embed/", "/shorts/")):
            video_id = parsed.path.split("/")[2] if len(parsed.path.split("/")) > 2 else ""
        else:
            video_id = ""
    else:
        video_id = ""

    return video_id or None


def _parse_iso8601_duration(value: str) -> int | None:
    """YouTube's contentDetails.duration is always a PT#H#M#S-shaped ISO 8601
    duration (no days/months/years for a video) -- a full ISO 8601 parser
    would be overkill for that fixed shape."""
    match = _ISO8601_DURATION_RE.fullmatch(value)
    if not match:
        return None
    hours, minutes, seconds = (int(g) if g else 0 for g in match.groups())
    return hours * 3600 + minutes * 60 + seconds


def _fetch_duration_seconds_sync(video_id: str, api_key: str) -> int | None:
    resp = requests.get(
        "https://www.googleapis.com/youtube/v3/videos",
        params={"id": video_id, "part": "contentDetails", "key": api_key},
        timeout=10,
    )
    resp.raise_for_status()
    items = resp.json().get("items") or []
    if not items:
        return None
    return _parse_iso8601_duration(items[0]["contentDetails"]["duration"])


def fetch_duration_seconds(video_url: str) -> int | None:
    """Looks up a YouTube video's length in seconds. Returns None (never
    raises) if YOUTUBE_API_KEY isn't configured, the URL isn't a recognizable
    YouTube link, the video can't be found, or the API call fails -- duration
    auto-fill is a nice-to-have, not something that should block saving a
    lesson."""
    settings = get_settings()
    if not settings.youtube_api_key:
        return None
    video_id = extract_youtube_video_id(video_url)
    if not video_id:
        return None
    try:
        return _fetch_duration_seconds_sync(video_id, settings.youtube_api_key)
    except (requests.RequestException, KeyError, ValueError, IndexError):
        return None


_VIDEO_ID_RE = re.compile(r"[A-Za-z0-9_-]{11}")
_YOUTUBE_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com"}
YOUTUBE_URL_ERROR = "Use a YouTube video link: youtube.com/watch?v=…, youtu.be/… or youtube.com/shorts/…"


def normalize_youtube_url(value: str | None) -> str | None:
    """The related-video field on lessons and blog posts (P6-06). Accepts a
    youtube.com/watch?v=ID, youtu.be/ID or youtube.com/shorts/ID link and
    returns it in one canonical form (https://www.youtube.com/watch?v=ID, or
    https://www.youtube.com/shorts/ID for a Short). Blank -> None. Anything
    else raises ValueError with a message an editor can act on."""
    if value is not None and not isinstance(value, str):
        raise ValueError(YOUTUBE_URL_ERROR)
    value = (value or "").strip()
    if not value:
        return None
    if "://" not in value:
        value = f"https://{value}"
    try:
        parsed = urlparse(value)
        host = (parsed.hostname or "").lower()
    except ValueError:
        raise ValueError(YOUTUBE_URL_ERROR) from None
    video_id, short = "", False
    if parsed.scheme in {"http", "https"}:
        parts = [p for p in parsed.path.split("/") if p]
        if host == "youtu.be" and len(parts) == 1:
            video_id = parts[0]
        elif host in _YOUTUBE_HOSTS:
            if parsed.path.rstrip("/") == "/watch":
                video_id = parse_qs(parsed.query).get("v", [""])[0]
            elif len(parts) == 2 and parts[0] == "shorts":
                video_id, short = parts[1], True
    if not _VIDEO_ID_RE.fullmatch(video_id):
        raise ValueError(YOUTUBE_URL_ERROR)
    return f"https://www.youtube.com/shorts/{video_id}" if short else f"https://www.youtube.com/watch?v={video_id}"


# A Pydantic field type for the related-video field: validated and normalised.
YoutubeUrl = Annotated[str | None, BeforeValidator(normalize_youtube_url)]
