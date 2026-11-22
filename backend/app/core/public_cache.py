"""Tiny in-process cache for the site-wide settings every page render reads
(menu, footer, SEO, feature switches).

Each page view used to fetch all four from Postgres; under a burst of
traffic (crawlers, a shared link) that exhausted the connection pool and
whole pages failed with TimeoutError. These rarely change, so they're kept
for a few seconds and dropped immediately when an admin saves them. The
app runs as a single process, so in-memory invalidation reaches every
request; edits made outside the API (ops workflows) show up within TTL.
"""

import asyncio
import time
from collections.abc import Awaitable, Callable
from typing import TypeVar

T = TypeVar("T")

TTL_SECONDS = 30.0

_values: dict[str, tuple[float, object]] = {}
_locks: dict[str, asyncio.Lock] = {}


async def cached(key: str, load: Callable[[], Awaitable[T]], ttl: float = TTL_SECONDS) -> T:
    hit = _values.get(key)
    if hit and hit[0] > time.monotonic():
        return hit[1]  # type: ignore[return-value]
    # One loader per key at a time, so a burst of requests on an empty
    # cache makes one database query, not one each.
    lock = _locks.setdefault(key, asyncio.Lock())
    async with lock:
        hit = _values.get(key)
        if hit and hit[0] > time.monotonic():
            return hit[1]  # type: ignore[return-value]
        value = await load()
        _values[key] = (time.monotonic() + ttl, value)
        return value


def invalidate(key: str) -> None:
    _values.pop(key, None)
