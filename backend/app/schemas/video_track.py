from collections.abc import Iterable
from typing import Protocol

from pydantic import BaseModel

from app.services.storage import playable_captions_url, playable_chapters_url, playable_video_url


class VideoTrackRead(BaseModel):
    """Another language's version of a lesson or lab video (Phase 9c, P9-30).
    English is the item's own video_url; these are listed only when it is ours too."""

    lang: str
    label: str
    video_url: str | None
    captions_url: str | None = None
    chapters_url: str | None = None
    duration_seconds: int | None = None


class _Track(Protocol):
    lang: str
    video_url: str | None
    duration_seconds: int | None


def learner_video_tracks(own_blob_video: bool, main_url: str | None, tracks: Iterable[_Track]) -> list[VideoTrackRead]:
    """Signed other-language tracks, only next to our own Blob video (the
    player switches between our files). `own_blob_video` is the item's
    video_provider == S3."""
    from app.models.course import VIDEO_TRACK_LANGS

    if not own_blob_video or not playable_captions_url(main_url):
        return []
    out = []
    for t in tracks or []:
        url = playable_video_url(t.video_url) if t.video_url else None
        if not url or url == t.video_url:  # not one of our pipeline blobs, or storage not configured
            continue
        out.append(VideoTrackRead(
            lang=t.lang, label=VIDEO_TRACK_LANGS.get(t.lang, t.lang), video_url=url,
            captions_url=playable_captions_url(t.video_url), chapters_url=playable_chapters_url(t.video_url),
            duration_seconds=t.duration_seconds,
        ))
    return out
