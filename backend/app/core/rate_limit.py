"""In-memory sliding-window rate limiting for public endpoints.

State lives in this process, which is fine while prod runs a single uvicorn
worker. With more workers or replicas each one would keep its own counts
(effectively multiplying the limits), and this should move to Redis.

Client IP resolution, which matters more than the counting:

- Requests from the internet reach the backend through Cloudflare, then
  Caddy. Caddy resolves the visitor IP from CF-Connecting-IP (trusted only
  from Cloudflare's ranges) and overwrites X-Forwarded-For with it, so any
  client-supplied value is discarded. See the Caddyfile.
- Login/register/password-reset and the server actions go browser ->
  Next.js -> backend:8000 directly, bypassing Caddy. Without help the
  backend would see the frontend container's IP for every user and one
  bucket would lock everyone out together. So the Next side forwards the
  X-Forwarded-For it received from Caddy (see frontend/src/lib/client-ip.ts).

The backend is also public at api.webmagicinformatica.com (through
Cloudflare and Caddy). There Caddy overwrites X-Forwarded-For, so it can't
be spoofed; only a direct call to backend:8000, which isn't published
outside the Docker network, can set it freely.

The same goes for the other headers the Next server adds on behalf of the
visitor (X-Client-Country, X-Client-UA, X-Anon-Id, X-Device-Token): Caddy
strips them from requests to api.webmagicinformatica.com, so only the Next
server can set them.
"""

import time
from collections import deque
from math import ceil

from fastapi import HTTPException, Request, status

_buckets: dict[str, deque[float]] = {}
_MAX_BUCKETS = 50_000  # memory bound; pruned whenever exceeded


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        # Rightmost entry is the one added by the nearest proxy we trust.
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def _prune(now: float) -> None:
    # Drop buckets whose newest hit is older than the longest window we use.
    cutoff = now - 3600
    for key in [k for k, hits in _buckets.items() if not hits or hits[-1] < cutoff]:
        del _buckets[key]


def hit(key: str, limit: int, window_seconds: int) -> None:
    """Records one attempt against `key`. Raises 429 if that pushes it over
    `limit` attempts within the last `window_seconds`."""
    now = time.monotonic()
    hits = _buckets.setdefault(key, deque())
    while hits and hits[0] <= now - window_seconds:
        hits.popleft()

    if len(hits) >= limit:
        retry_after = max(1, ceil(hits[0] + window_seconds - now))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many attempts. Please wait a few minutes and try again.",
            headers={"Retry-After": str(retry_after)},
        )

    hits.append(now)
    if len(_buckets) > _MAX_BUCKETS:
        _prune(now)


def rate_limit(scope: str, limit: int, window_seconds: int):
    """FastAPI dependency: per-client-IP limit for one endpoint. Limits are
    deliberately generous, since a whole classroom can share one IP."""

    async def dependency(request: Request) -> None:
        hit(f"{scope}:ip:{client_ip(request)}", limit, window_seconds)

    return dependency


def limit_identifier(scope: str, identifier: str, limit: int, window_seconds: int) -> None:
    """Per-account limit (e.g. per email), called inside a handler once the
    payload is parsed. Stops slow distributed guessing against one account."""
    hit(f"{scope}:id:{identifier.strip().lower()}", limit, window_seconds)
