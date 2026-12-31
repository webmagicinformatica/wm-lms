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
    # AI course assistant (app/services/course_assistant.py).
    anthropic_api_key: str = ""
    ai_assistant_model: str = "claude-haiku-5-5"
    ai_assistant_daily_limit: int = 20
    razorpay_webhook_secret: str = ""
    # Cloudflare Turnstile (CAPTCHA) on the contact form (CF-01). Blank secret = CAPTCHA off;
    # the hidden trap field still works. Site key is public and goes to the frontend.
    turnstile_secret_key: str = ""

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

    # Google Calendar (Calendar API) — creates a Meet-enabled calendar event
    # and invites both parties whenever an instructor office-hours slot or
    # an advisor callback is booked. A separate OAuth 2.0 Web application
    # client from google_contacts_client_id above (different scope), same
    # one-client-per-capability convention. Leave blank to disable: the
    # connect flow returns 503, and create_meet_event() silently returns
    # None (bookings still succeed, just without a Meet link).
    google_calendar_client_id: str = ""
    google_calendar_client_secret: str = ""
    google_calendar_redirect_uri: str = ""

    # Gmail send (Gmail API, gmail.send scope) — lets an admin connect a real
    # Gmail account via OAuth and send all app emails through it, as an
    # alternative to entering raw SMTP host/username/app-password on
    # SmtpSettings. A separate OAuth 2.0 Web application client from the
    # others above (different scope), same one-client-per-capability
    # convention. Leave blank to disable: the connect flow returns 503, and
    # app.services.mailer falls back to SmtpSettings.
    google_gmail_client_id: str = ""
    google_gmail_client_secret: str = ""
    google_gmail_redirect_uri: str = ""

    # YouTube Data API v3 — used to auto-fill Lesson.duration_seconds from a
    # video's actual length when an instructor pastes a YouTube video_url.
    # Leave blank to disable: the lesson just keeps whatever duration_seconds
    # was entered manually (or None) rather than erroring.
    youtube_api_key: str = ""

    # Serves /docs, /redoc and /openapi.json. On for local dev; prod sets
    # ENABLE_API_DOCS=false so the full route map (admin endpoints included)
    # isn't public.
    enable_api_docs: bool = True

    # Public site origin, used to print a verification URL on generated
    # certificate PDFs (e.g. https://webmagicinformatica.com).
    frontend_base_url: str = "http://localhost:3000"
    # Come-back reminder emails sent per hour at most (P6-15). Azure Communication
    # Services caps emails per hour for the whole subscription; reminders stay under
    # this so password resets and receipts always get through. Raise it after
    # Azure raises the quota.
    bulk_emails_per_hour: int = 40

    # Azure Communication Services Email (app.services.azure_email). When both
    # are set, all site email goes through Azure; authentication is the VM's
    # managed identity, so there is no key. Empty = use Gmail/SMTP settings.
    acs_email_endpoint: str = ""
    acs_email_sender: str = ""


@lru_cache
def get_settings() -> Settings:
    return Settings()
