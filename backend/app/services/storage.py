import re
import uuid
from datetime import datetime, timedelta, timezone

from azure.storage.blob import BlobClient, BlobSasPermissions, ContentSettings, generate_blob_sas

from app.config import get_settings

UPLOAD_URL_TTL_MINUTES = 15


def _account_name_and_key(connection_string: str) -> tuple[str, str]:
    parts = dict(
        item.split("=", 1) for item in connection_string.split(";") if "=" in item
    )
    return parts["AccountName"], parts["AccountKey"]


def generate_upload_sas(file_name: str) -> tuple[str, str, datetime]:
    """Returns (upload_url_with_sas, public_blob_url, expires_at).

    The caller PUTs the file directly to `upload_url_with_sas` from the
    browser; the backend never proxies the file body. The uploader is
    responsible for setting the `x-ms-blob-content-type` request header on
    that PUT — a write-only SAS token has no way to enforce or store the
    blob's content-type itself (Azure only accepts that from the PUT request).
    """
    settings = get_settings()
    account_name, account_key = _account_name_and_key(settings.azure_storage_connection_string)
    container = settings.azure_storage_container

    extension = file_name.rsplit(".", 1)[-1] if "." in file_name else ""
    blob_name = f"{uuid.uuid4()}.{extension}" if extension else str(uuid.uuid4())

    expires_at = datetime.now(timezone.utc) + timedelta(minutes=UPLOAD_URL_TTL_MINUTES)
    sas_token = generate_blob_sas(
        account_name=account_name,
        container_name=container,
        blob_name=blob_name,
        account_key=account_key,
        permission=BlobSasPermissions(write=True, create=True),
        expiry=expires_at,
    )

    account_url = f"https://{account_name}.blob.core.windows.net"
    upload_url = f"{account_url}/{container}/{blob_name}?{sas_token}"
    public_url = f"{account_url}/{container}/{blob_name}"
    return upload_url, public_url, expires_at


def upload_bytes(blob_name: str, data: bytes, content_type: str) -> str:
    """Uploads server-generated file bytes (e.g. a rendered certificate PDF)
    straight to Azure Blob Storage using the account credentials, unlike
    generate_upload_sas above which hands the browser a write-only URL for a
    user-supplied file. Returns the public blob URL."""
    settings = get_settings()
    container = settings.azure_storage_container
    client = BlobClient.from_connection_string(
        settings.azure_storage_connection_string, container_name=container, blob_name=blob_name
    )
    client.upload_blob(data, overwrite=True, content_settings=ContentSettings(content_type=content_type))
    account_name, _ = _account_name_and_key(settings.azure_storage_connection_string)
    return f"https://{account_name}.blob.core.windows.net/{container}/{blob_name}"


def get_blob_properties(blob_name: str):
    """The blob's properties (size, content_settings.content_type, ...).
    Raises azure.core.exceptions.ResourceNotFoundError when it doesn't exist.
    Blocking network call: run it in a thread from async code."""
    settings = get_settings()
    client = BlobClient.from_connection_string(
        settings.azure_storage_connection_string,
        container_name=settings.azure_storage_container,
        blob_name=blob_name,
    )
    return client.get_blob_properties()


def delete_blob(blob_name: str) -> None:
    """Removes a blob outright. Used by DB backup retention cleanup so old
    dumps don't accumulate in the storage account indefinitely."""
    settings = get_settings()
    client = BlobClient.from_connection_string(
        settings.azure_storage_connection_string,
        container_name=settings.azure_storage_container,
        blob_name=blob_name,
    )
    client.delete_blob()


def download_bytes(blob_name: str) -> bytes:
    """Reads a blob back through the account credentials rather than a public
    URL -- this storage account has anonymous blob access disabled, so
    bare blob URLs (as returned by upload_bytes/generate_upload_sas above)
    aren't fetchable by a browser. Used to stream certificate PDFs through
    an authenticated backend route instead."""
    settings = get_settings()
    client = BlobClient.from_connection_string(
        settings.azure_storage_connection_string,
        container_name=settings.azure_storage_container,
        blob_name=blob_name,
    )
    return client.download_blob().readall()


def open_blob_download(blob_name: str):
    """Starts a blob download and returns the SDK's StorageStreamDownloader
    without reading the body, so callers can stream it in chunks (via
    .chunks()) instead of holding a whole multi-hundred-MB backup in memory
    like download_bytes does. This makes a blocking network call -- call it
    from a threadpool in async code."""
    settings = get_settings()
    client = BlobClient.from_connection_string(
        settings.azure_storage_connection_string,
        container_name=settings.azure_storage_container,
        blob_name=blob_name,
    )
    return client.download_blob()


def _account_url_and_container() -> tuple[str, str, str, str]:
    settings = get_settings()
    account_name, account_key = _account_name_and_key(settings.azure_storage_connection_string)
    return f"https://{account_name}.blob.core.windows.net", settings.azure_storage_container, account_name, account_key


def blob_public_url(blob_name: str) -> str:
    """The bare blob URL (no SAS). Not fetchable by browsers on its own:
    anonymous access is off, see blob_read_url."""
    account_url, container, _, _ = _account_url_and_container()
    return f"{account_url}/{container}/{blob_name}"


def blob_write_sas_url(blob_name: str, ttl: timedelta) -> str:
    """A write-only (create + write) URL for one named blob, e.g. the course
    studio renderer's MP4 upload. It can't read or list anything."""
    account_url, container, account_name, account_key = _account_url_and_container()
    sas = generate_blob_sas(
        account_name=account_name,
        container_name=container,
        blob_name=blob_name,
        account_key=account_key,
        permission=BlobSasPermissions(write=True, create=True),
        expiry=datetime.now(timezone.utc) + ttl,
    )
    return f"{account_url}/{container}/{blob_name}?{sas}"


# Served type forced on read links (rsct), whatever type the uploader set.
_FORCED_TYPES = {".mp4": "video/mp4", ".vtt": "text/vtt"}


def blob_read_url(blob_name: str, ttl: timedelta) -> str:
    """A short-lived read-only URL for one blob (anonymous access is off).
    .mp4 and .vtt links force their content type, so an upload with a wrong
    type can't be served as something else (e.g. HTML)."""
    account_url, container, account_name, account_key = _account_url_and_container()
    extra = {}
    for ext, ctype in _FORCED_TYPES.items():
        if blob_name.lower().endswith(ext):
            extra["content_type"] = ctype
    sas = generate_blob_sas(
        account_name=account_name,
        container_name=container,
        blob_name=blob_name,
        account_key=account_key,
        permission=BlobSasPermissions(read=True),
        expiry=datetime.now(timezone.utc) + ttl,
        **extra,
    )
    return f"{account_url}/{container}/{blob_name}?{sas}"


VIDEO_READ_TTL = timedelta(hours=6)


_UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
# Only course studio renders and video pipeline uploads are ever signed for playback: the container also
# holds backups and certificates, and lesson video URLs can be set by staff.
_STUDIO_VIDEO = re.compile(rf"course-studio/{_UUID}/{_UUID}/{_UUID}\.mp4")
# Phase 8d video pipeline uploads: video-pipeline/{lesson_id}/{upload_id}.mp4.
_PIPELINE_VIDEO = re.compile(rf"video-pipeline/({_UUID})/{_UUID}\.mp4")
# P9-30 lab walkthroughs: video-pipeline/labs/{lab_id}/{upload_id}.mp4 (never matches the lesson pattern).
_PIPELINE_LAB_VIDEO = re.compile(rf"video-pipeline/labs/({_UUID})/{_UUID}\.mp4")


def pipeline_blob_names(lesson_id: uuid.UUID | str, upload_id: uuid.UUID | str) -> tuple[str, str]:
    """(video, captions) blob names of one video pipeline upload."""
    base = f"video-pipeline/{uuid.UUID(str(lesson_id))}/{uuid.UUID(str(upload_id))}"
    return f"{base}.mp4", f"{base}.vtt"


def pipeline_lab_blob_names(lab_id: uuid.UUID | str, upload_id: uuid.UUID | str) -> tuple[str, str]:
    """(video, captions) blob names of one video pipeline upload for a lab (P9-30)."""
    base = f"video-pipeline/labs/{uuid.UUID(str(lab_id))}/{uuid.UUID(str(upload_id))}"
    return f"{base}.mp4", f"{base}.vtt"


def chapters_blob_name(video_blob: str) -> str:
    """The WebVTT chapters blob next to a lesson video: same name, .chapters.vtt
    instead of .mp4 (course studio renders and video pipeline uploads)."""
    return video_blob.removesuffix(".mp4") + ".chapters.vtt"


def companion_blobs(video_blob: str) -> list[str]:
    """A lesson video blob and the files stored next to it (captions, chapters)."""
    base = video_blob.removesuffix(".mp4")
    return [f"{base}.mp4", f"{base}.vtt", f"{base}.chapters.vtt"]


def video_blob_of(name: str) -> str:
    """The .mp4 a captions or chapters blob belongs to (the name itself for an .mp4)."""
    for suffix in (".chapters.vtt", ".vtt"):
        if name.endswith(suffix):
            return name[: -len(suffix)] + ".mp4"
    return name


def _own_blob_name(url: str) -> str | None:
    """The blob name of an unsigned URL in our own container, else None."""
    if "?" in url or "#" in url:
        return None
    try:
        account_url, container, _, _ = _account_url_and_container()
    except (KeyError, ValueError):
        return None
    prefix = f"{account_url}/{container}/"
    if not url.startswith(prefix):
        return None
    return url[len(prefix):]


def pipeline_video_blob(url: str | None, lesson_id: uuid.UUID | str | None = None) -> str | None:
    """The blob name of an unsigned video pipeline upload in our container
    (for `lesson_id` only, when given), else None."""
    name = _own_blob_name(url) if url else None
    if name is None:
        return None
    m = _PIPELINE_VIDEO.fullmatch(name)
    if m is None:
        return None
    if lesson_id is not None and m.group(1) != str(lesson_id).lower():
        return None
    return name


def pipeline_lab_video_blob(url: str | None, lab_id: uuid.UUID | str | None = None) -> str | None:
    """The blob name of an unsigned video pipeline lab upload in our container
    (for `lab_id` only, when given), else None."""
    name = _own_blob_name(url) if url else None
    if name is None:
        return None
    m = _PIPELINE_LAB_VIDEO.fullmatch(name)
    if m is None:
        return None
    if lab_id is not None and m.group(1) != str(lab_id).lower():
        return None
    return name


def _studio_video_blob(url: str) -> str | None:
    """The blob name of an unsigned course studio render or video pipeline
    upload (lesson or lab) in our container, else None."""
    name = _own_blob_name(url)
    if name is None:
        return None
    if _STUDIO_VIDEO.fullmatch(name) or _PIPELINE_VIDEO.fullmatch(name) or _PIPELINE_LAB_VIDEO.fullmatch(name):
        return name
    return None


def playable_video_url(url: str | None) -> str | None:
    """For a course studio render or video pipeline upload in our own container (video_provider S3),
    a read SAS URL the browser can play; any other URL
    (YouTube, Vimeo, external hosts, already-signed links) is returned as is.
    Never raises: without storage settings the URL comes back unchanged."""
    if not url:
        return url
    name = _studio_video_blob(url)
    if name is None:
        return url
    try:
        return blob_read_url(name, VIDEO_READ_TTL)
    except Exception:  # a bad key must not break lesson pages
        return url


def playable_captions_url(url: str | None) -> str | None:
    """Read link for the WebVTT captions the course studio renderer (or the
    video pipeline) uploads next to a lesson video (same blob name, .vtt
    instead of .mp4). None for anything that isn't a course studio render or
    video pipeline upload in our own container."""
    name = _studio_video_blob(url) if url else None
    if name is None:
        return None
    try:
        return blob_read_url(name[:-4] + ".vtt", VIDEO_READ_TTL)
    except Exception:  # captions are optional; never break the lesson page
        return None


def playable_chapters_url(url: str | None) -> str | None:
    """Read link for the WebVTT chapters file stored next to a lesson video
    (same blob name, .chapters.vtt instead of .mp4). Like captions it is
    optional: no existence check here, the player hides chapters on a 404.
    None for anything that isn't a course studio render or video pipeline
    upload in our own container."""
    name = _studio_video_blob(url) if url else None
    if name is None:
        return None
    try:
        return blob_read_url(chapters_blob_name(name), VIDEO_READ_TTL)
    except Exception:  # noqa: BLE001  # chapters are optional; never break the lesson page
        return None
