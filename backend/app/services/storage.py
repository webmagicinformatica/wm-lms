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


def blob_read_url(blob_name: str, ttl: timedelta) -> str:
    """A short-lived read-only URL for one blob (anonymous access is off)."""
    account_url, container, account_name, account_key = _account_url_and_container()
    sas = generate_blob_sas(
        account_name=account_name,
        container_name=container,
        blob_name=blob_name,
        account_key=account_key,
        permission=BlobSasPermissions(read=True),
        expiry=datetime.now(timezone.utc) + ttl,
    )
    return f"{account_url}/{container}/{blob_name}?{sas}"


VIDEO_READ_TTL = timedelta(hours=6)


_UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
# Only course studio renders are ever signed for playback: the container also
# holds backups and certificates, and lesson video URLs can be set by staff.
_STUDIO_VIDEO = re.compile(rf"course-studio/{_UUID}/{_UUID}/{_UUID}\.mp4")


def _studio_video_blob(url: str) -> str | None:
    """The blob name of an unsigned course studio render in our container, else None."""
    if "?" in url or "#" in url:
        return None
    try:
        account_url, container, _, _ = _account_url_and_container()
    except (KeyError, ValueError):
        return None
    prefix = f"{account_url}/{container}/"
    if not url.startswith(prefix):
        return None
    name = url[len(prefix):]
    return name if _STUDIO_VIDEO.fullmatch(name) else None


def playable_video_url(url: str | None) -> str | None:
    """For a course studio render in our own container (video_provider S3),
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
    """Read link for the WebVTT captions the course studio renderer uploads
    next to a rendered lesson video (same blob name, .vtt instead of .mp4).
    None for anything that isn't a course studio render in our own container."""
    name = _studio_video_blob(url) if url else None
    if name is None:
        return None
    try:
        return blob_read_url(name[:-4] + ".vtt", VIDEO_READ_TTL)
    except Exception:  # captions are optional; never break the lesson page
        return None
