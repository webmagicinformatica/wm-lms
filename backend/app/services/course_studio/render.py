"""Video renders on GitHub Actions (docs/course-studio.md "Render API").

The LMS gives each render a fresh render_id and dispatches the renderer
workflow with only that id. The runner then fetches the job and reports back
with HMAC-SHA256(render_secret, f"{render_id}.{unix_ts}") in
X-Render-Signature / X-Render-Timestamp; the secret is generated here and
shown once to the admin to save as the repo secret RENDER_SHARED_SECRET."""

import hashlib
import hmac
import logging
import re
import secrets
import time
import uuid
from datetime import UTC, datetime, timedelta

import httpx2 as httpx  # ships with the anthropic SDK (as in ai_providers)

from app.core.crypto import decrypt_secret
from app.models.course_studio import CourseGenItem, CourseStudioSettings

log = logging.getLogger(__name__)

SIGNATURE_WINDOW_SECONDS = 600
UPLOAD_TTL = timedelta(hours=6)
VOICE = "kokoro:am_fenrir"


class RenderNotReady(Exception):
    """Rendering can't start: a readable reason for the admin (HTTP 409)."""


class DispatchError(Exception):
    """GitHub refused or couldn't be reached."""


def new_render_secret() -> str:
    return secrets.token_hex(32)


_HEX64 = re.compile(r"[0-9a-f]{64}")


def body_hash(body: bytes) -> str:
    return hashlib.sha256(body or b"").hexdigest()


def sign(secret: str, render_id: str, ts: int | str, *, method: str, action: str, body: bytes = b"") -> str:
    """HMAC-SHA256 over method, render id, endpoint ("job" or "callback"),
    timestamp and the body's SHA-256, so a signature only fits the one
    request it was made for."""
    msg = f"{method.upper()}\n{render_id}\n{action}\n{ts}\n{body_hash(body)}"
    return hmac.new(secret.encode(), msg.encode(), hashlib.sha256).hexdigest()


def verify_signature(
    secret: str,
    render_id: str,
    ts_header: str | None,
    sig_header: str | None,
    *,
    method: str,
    action: str,
    body: bytes = b"",
    now: float | None = None,
) -> bool:
    """Constant-time check of the runner's signature, within 10 minutes."""
    if not secret or not ts_header or not sig_header:
        return False
    sig = sig_header.strip().lower()
    if not _HEX64.fullmatch(sig):
        return False
    try:
        ts = int(ts_header)
    except ValueError:
        return False
    now = time.time() if now is None else now
    if abs(now - ts) > SIGNATURE_WINDOW_SECONDS:
        return False
    expected = sign(secret, render_id, ts, method=method, action=action, body=body)
    return hmac.compare_digest(expected.encode(), sig.encode())


def render_problem(s: CourseStudioSettings) -> str | None:
    """Why renders can't be sent now, or None."""
    if not s.render_enabled:
        return "Video rendering is switched off. Turn it on in Course studio settings."
    if not s.encrypted_github_token or not decrypt_secret(s.encrypted_github_token):
        return "Add the GitHub token for the renderer repository in Course studio settings first."
    if not s.encrypted_render_secret or not decrypt_secret(s.encrypted_render_secret):
        return "Generate the render secret in Course studio settings (and save it in the renderer repository) first."
    if not s.render_repo or "/" not in s.render_repo or not s.render_workflow:
        return "Set the renderer repository (owner/name) and workflow file in Course studio settings."
    return None


# The workflow times out at 120 minutes; past this the run is assumed lost.
RENDER_STALE_AFTER = timedelta(minutes=150)
IN_FLIGHT = ("queued", "rendering")


def render_in_flight(item: CourseGenItem, now: datetime | None = None) -> bool:
    """A render was sent recently and hasn't reported back yet."""
    if item.render_status not in IN_FLIGHT or item.render_started_at is None:
        return False
    return (now or datetime.now(UTC)) - item.render_started_at < RENDER_STALE_AFTER


def can_render(item: CourseGenItem) -> bool:
    return item.kind == "lesson" and bool(item.script) and bool(item.scene_plan)


def blob_names(item: CourseGenItem) -> tuple[str, str]:
    base = f"course-studio/{item.job_id}/{item.id}/{item.render_id}"
    return f"{base}.mp4", f"{base}.vtt"


async def dispatch_workflow(s: CourseStudioSettings, render_id: str) -> None:
    """POST workflow_dispatch for one render. Raises DispatchError."""
    token = decrypt_secret(s.encrypted_github_token or "")
    url = f"https://api.github.com/repos/{s.render_repo}/actions/workflows/{s.render_workflow}/dispatches"
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    body = {"ref": "main", "inputs": {"render_id": render_id}}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            res = await client.post(url, json=body, headers=headers)
    except httpx.HTTPError as exc:
        raise DispatchError("Couldn't reach GitHub to start the render.") from exc
    if res.status_code in (200, 201, 204):
        return
    if res.status_code in (401, 403):
        raise DispatchError("GitHub refused the token (it needs Actions: read and write on the renderer repository).")
    if res.status_code == 404:
        raise DispatchError(f"GitHub couldn't find the workflow {s.render_workflow} in {s.render_repo}.")
    try:
        detail = res.json().get("message") or res.text[:200]
    except ValueError:
        detail = res.text[:200]
    log.error("render dispatch failed %s: %s", res.status_code, detail)
    raise DispatchError(f"GitHub returned an error ({res.status_code}): {detail}")


def prepare_render(item: CourseGenItem) -> None:
    """A fresh render_id (links held by an older run stop working), queued.
    Committed before the dispatch, so the runner can never ask too early."""
    item.render_id = uuid.uuid4()
    item.render_started_at = datetime.now(UTC)
    item.render_status = "queued"
    item.render_error = None
    item.render_run_url = None


async def dispatch_item(s: CourseStudioSettings, item: CourseGenItem) -> None:
    """Dispatches the workflow; a failure is stored on the item. The caller commits."""
    try:
        await dispatch_workflow(s, str(item.render_id))
    except DispatchError as exc:
        item.render_status = "failed"
        item.render_error = str(exc)
