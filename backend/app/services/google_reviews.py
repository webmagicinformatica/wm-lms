import asyncio
from datetime import datetime, timedelta, timezone

import requests
from sqlalchemy import delete, func, select

from app.config import get_settings
from app.database import AsyncSessionLocal
from app.models.google_review import GoogleReview

# Google's Place Details "reviews" field returns at most 5 reviews (Google's
# own API limitation, not something a client can page around) -- Google
# picks which 5 are "most relevant". There is no way to retrieve all 230+
# reviews through this API; this is a small live sample, not the full list.
SYNC_INTERVAL_DAYS = 30

_place_id_cache: dict = {"place_id": None}


def _find_place_id(api_key: str, query: str) -> str | None:
    resp = requests.get(
        "https://maps.googleapis.com/maps/api/place/findplacefromtext/json",
        params={"input": query, "inputtype": "textquery", "fields": "place_id", "key": api_key},
        timeout=10,
    )
    resp.raise_for_status()
    candidates = resp.json().get("candidates") or []
    return candidates[0]["place_id"] if candidates else None


def _fetch_place_reviews(api_key: str, place_id: str) -> list[dict]:
    resp = requests.get(
        "https://maps.googleapis.com/maps/api/place/details/json",
        params={
            "place_id": place_id,
            "fields": "reviews,rating,user_ratings_total",
            "key": api_key,
        },
        timeout=10,
    )
    resp.raise_for_status()
    result = resp.json().get("result", {})
    return [
        {
            "author_name": r.get("author_name"),
            "profile_photo_url": r.get("profile_photo_url"),
            "rating": r.get("rating"),
            "text": r.get("text"),
            "relative_time_description": r.get("relative_time_description"),
            "time": r.get("time"),
        }
        for r in result.get("reviews", [])
    ]


def _resolve_place_id_sync() -> str | None:
    settings = get_settings()
    if settings.google_place_id:
        _place_id_cache["place_id"] = settings.google_place_id
        return settings.google_place_id
    if _place_id_cache["place_id"]:
        return _place_id_cache["place_id"]
    place_id = _find_place_id(settings.google_places_api_key, settings.google_place_search_query)
    if place_id:
        _place_id_cache["place_id"] = place_id
    return place_id


def _sync_reviews_blocking() -> list[dict]:
    """Runs the actual blocking HTTP calls -- always called via asyncio.to_thread."""
    settings = get_settings()
    place_id = _resolve_place_id_sync()
    if not place_id:
        return []
    return _fetch_place_reviews(settings.google_places_api_key, place_id)


def get_profile_url() -> str | None:
    """Link to the business's public Google Maps listing -- used to make the
    review widget clickable ("see all our reviews on Google")."""
    place_id = _place_id_cache["place_id"] or get_settings().google_place_id or None
    if not place_id:
        return None
    return f"https://www.google.com/maps/place/?q=place_id:{place_id}"


async def sync_reviews_to_db() -> int:
    """Fetches fresh reviews from Google and replaces the google_reviews
    table wholesale (Google only ever returns its top ~5 "most relevant"
    reviews, so there's no meaningful history to accumulate). Returns the
    number of reviews stored; no-op (returns 0) if GOOGLE_PLACES_API_KEY
    isn't configured."""
    settings = get_settings()
    if not settings.google_places_api_key:
        return 0

    reviews = await asyncio.to_thread(_sync_reviews_blocking)

    async with AsyncSessionLocal() as db:
        await db.execute(delete(GoogleReview))
        for r in reviews:
            db.add(
                GoogleReview(
                    author_name=r.get("author_name"),
                    profile_photo_url=r.get("profile_photo_url"),
                    rating=r.get("rating") or 0,
                    text=r.get("text"),
                    relative_time_description=r.get("relative_time_description"),
                    review_time=r.get("time"),
                )
            )
        await db.commit()
    return len(reviews)


async def needs_sync() -> bool:
    """True if we've never synced, or the last sync was >= SYNC_INTERVAL_DAYS
    ago. The background loop in app.main checks this once a day."""
    async with AsyncSessionLocal() as db:
        last_fetched = await db.scalar(select(func.max(GoogleReview.fetched_at)))
    if last_fetched is None:
        return True
    return datetime.now(timezone.utc) - last_fetched >= timedelta(days=SYNC_INTERVAL_DAYS)
