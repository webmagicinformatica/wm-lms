import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class AIProvider(Base):
    """An AI model connection added in Admin > AI Models. `kind` is
    "anthropic" (Claude, via Anthropic's SDK) or "openai_compatible" (any
    provider speaking the OpenAI chat-completions format at `base_url`:
    OpenAI, Google Gemini, Groq, OpenRouter, DeepSeek, Mistral, Ollama...).
    The API key is stored encrypted (app/core/crypto) and never sent back to
    the browser. The one row with is_active powers the course assistant."""

    __tablename__ = "ai_providers"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(100))
    kind: Mapped[str] = mapped_column(String(32))
    base_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    model: Mapped[str] = mapped_column(String(200))
    encrypted_api_key: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    key_hint: Mapped[str | None] = mapped_column(String(8), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
