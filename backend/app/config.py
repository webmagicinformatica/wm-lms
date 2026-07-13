from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+asyncpg://lms:lms@localhost:5432/lms"

    jwt_secret_key: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 30

    cors_origins: list[str] = [
        "http://localhost:3000",
        "https://webmagicinformatica.com",
        "https://www.webmagicinformatica.com",
    ]

    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""

    azure_storage_connection_string: str = ""
    azure_storage_container: str = "lms-files"

    # Google Places API — powers the live reviews widget. Leave blank to
    # disable (the endpoint returns an empty list rather than erroring).
    # google_place_id can be left blank too: the service will look it up once
    # via Find Place From Text using google_place_search_query, then cache it.
    google_places_api_key: str = ""
    google_place_id: str = ""
    google_place_search_query: str = "WebMagic Informatica, Jambli Naka, Thane West, Thane, Maharashtra"

    # "Sign in with Google" (Google Identity Services) — verifies the ID
    # token the frontend gets back from the GIS button/One Tap. Leave blank
    # to disable: /api/auth/google returns 503 rather than erroring.
    google_client_id: str = ""

    # Google Contacts sync (People API) — a separate OAuth 2.0 Web
    # application client from google_client_id above, since this needs a
    # server-side authorization-code exchange + refresh token (offline
    # access to the contacts scope), not just an id-token verification.
    # Leave blank to disable: the connect flow returns 503 rather than
    # erroring, and sync_google_contact() silently no-ops.
    google_contacts_client_id: str = ""
    google_contacts_client_secret: str = ""
    google_contacts_redirect_uri: str = ""

    # YouTube Data API v3 — used to auto-fill Lesson.duration_seconds from a
    # video's actual length when an instructor pastes a YouTube video_url.
    # Leave blank to disable: the lesson just keeps whatever duration_seconds
    # was entered manually (or None) rather than erroring.
    youtube_api_key: str = ""

    # Public site origin, used to print a verification URL on generated
    # certificate PDFs (e.g. https://webmagicinformatica.com).
    frontend_base_url: str = "http://localhost:3000"


@lru_cache
def get_settings() -> Settings:
    return Settings()
