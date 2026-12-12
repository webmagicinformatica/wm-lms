"""One call shape for every AI model connection (Admin > AI Models).

- kind "anthropic": Claude through Anthropic's official SDK.
- kind "openai_compatible": any provider that speaks the OpenAI
  chat-completions format at `base_url` (OpenAI, Google Gemini's OpenAI
  endpoint, Groq, OpenRouter, DeepSeek, Mistral, a self-hosted Ollama...).
- kind "azure_openai": a model deployed in your Azure OpenAI / Azure AI
  Foundry resource (billed to your Azure subscription and credits).
  `base_url` is the resource endpoint, `model` is the deployment name.

`active_provider()` picks the connection marked active; without one it
falls back to the ANTHROPIC_API_KEY server setting, so existing setups keep
working.
"""

import logging
import re
from dataclasses import dataclass, replace

import anthropic
import httpx2 as httpx  # ships with the anthropic SDK
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.crypto import decrypt_secret
from app.models.ai_provider import AIProvider

log = logging.getLogger(__name__)

KINDS = ("anthropic", "openai_compatible", "azure_openai")

# Claude models offered before a key is pasted (the live list replaces
# these once the key is loaded). First one is the recommended default.
ANTHROPIC_SUGGESTED = [
    {"id": "claude-haiku-5-5", "label": "Claude Haiku 5.5 (fast, lowest cost, recommended)"},
    {"id": "claude-sonnet-5-5", "label": "Claude Sonnet 5.5 (balanced)"},
    {"id": "claude-opus-5-5", "label": "Claude Opus 5.5 (most capable Opus)"},
]

# Shown in the admin form to pre-fill a new connection. The model list for
# each comes live from the provider (list_models) once a key is entered.
PRESETS = [
    {
        "label": "Anthropic (Claude)",
        "kind": "anthropic",
        "base_url": None,
        "model": "claude-haiku-5-5",
        "suggested_models": ANTHROPIC_SUGGESTED,
    },
    {
        "label": "Azure OpenAI (your Azure credits)",
        "kind": "azure_openai",
        "base_url": "",
        "model": "",
    },
    {"label": "OpenAI", "kind": "openai_compatible", "base_url": "https://api.openai.com/v1", "model": ""},
    {
        "label": "Google Gemini",
        "kind": "openai_compatible",
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai",
        "model": "",
    },
    {"label": "Groq", "kind": "openai_compatible", "base_url": "https://api.groq.com/openai/v1", "model": ""},
    {"label": "OpenRouter", "kind": "openai_compatible", "base_url": "https://openrouter.ai/api/v1", "model": ""},
    {"label": "DeepSeek", "kind": "openai_compatible", "base_url": "https://api.deepseek.com/v1", "model": ""},
    {"label": "Mistral", "kind": "openai_compatible", "base_url": "https://api.mistral.ai/v1", "model": ""},
    {"label": "Custom (OpenAI-compatible)", "kind": "openai_compatible", "base_url": "", "model": ""},
]


@dataclass
class ProviderConfig:
    name: str
    kind: str
    base_url: str | None
    model: str
    api_key: str

    @property
    def label(self) -> str:
        return f"{self.name} · {self.model}"[:200]


@dataclass
class Completion:
    text: str
    stop: str  # "end" | "max_tokens" | "refusal"
    input_tokens: int | None
    output_tokens: int | None
    # Part of input_tokens the provider served from its prompt cache (billed
    # cheaper), when it says so (`usage.prompt_tokens_details.cached_tokens`).
    cached_tokens: int | None = None


@dataclass(frozen=True)
class CallOptions:
    """Per-call extras for complete_with(); the defaults reproduce complete()."""

    timeout: float | None = None  # seconds; None = the kind's usual timeout
    reasoning_effort: str | None = None  # "low" | "medium" | "high" (GPT-5 / o-series only)
    json_mode: bool = False  # ask chat-completions providers for a JSON object
    max_retries: int | None = None  # SDK retries (Anthropic); None = the usual 2


class AIProviderError(Exception):
    """A user-presentable failure (bad key, rate limit, provider down).

    maybe_billed: the request reached the provider and may have been charged
    even though no usable answer came back (timeout, dropped connection, 5xx)."""

    def __init__(self, message: str = "", *, maybe_billed: bool = False) -> None:
        super().__init__(message)
        self.maybe_billed = maybe_billed


def config_from_row(row: AIProvider) -> ProviderConfig:
    return ProviderConfig(
        name=row.name,
        kind=row.kind,
        base_url=row.base_url,
        model=row.model,
        api_key=decrypt_secret(row.encrypted_api_key) if row.encrypted_api_key else "",
    )


async def active_provider(db: AsyncSession) -> ProviderConfig | None:
    row = await db.scalar(select(AIProvider).where(AIProvider.is_active.is_(True)).limit(1))
    if row is not None:
        return config_from_row(row)
    settings = get_settings()
    if settings.anthropic_api_key:
        return ProviderConfig("Anthropic (server setting)", "anthropic", None, settings.ai_assistant_model, settings.anthropic_api_key)
    return None


# Models that can't hold a chat (OpenAI-style /models lists everything).
NON_CHAT = re.compile(
    r"embed|tts|whisper|dall-e|davinci|babbage|moderation|transcribe|audio|realtime|image|search|"
    r"rerank|guard|vision-preview|speech|aqa|imagen|veo",
    re.I,
)


async def list_models(kind: str, base_url: str | None, api_key: str) -> list[dict]:
    """The models this key can use, newest/most relevant first, as
    [{"id", "label"}]. Raises AIProviderError with a readable reason."""
    if kind == "anthropic":
        if not api_key:
            return ANTHROPIC_SUGGESTED
        client = anthropic.AsyncAnthropic(api_key=api_key, timeout=30, max_retries=1)
        try:
            models = [m async for m in client.models.list(limit=100)]
        except anthropic.AuthenticationError as exc:
            raise AIProviderError("The Anthropic API key was rejected.") from exc
        except anthropic.APIError as exc:
            raise AIProviderError("Couldn't load the model list from Anthropic.") from exc
        return [{"id": m.id, "label": f"{m.display_name} ({m.id})"} for m in models]
    if kind == "azure_openai":
        raise AIProviderError(
            "Azure doesn't share its deployment list with this page: type the deployment name "
            "(Azure AI Foundry → Deployments), then press Test."
        )
    if not base_url:
        raise AIProviderError("Enter the API address first.")
    headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            res = await client.get(base_url.rstrip("/") + "/models", headers=headers)
    except httpx.HTTPError as exc:
        raise AIProviderError(f"Couldn't reach {base_url}.") from exc
    if res.status_code in (401, 403):
        raise AIProviderError("The API key was rejected by the provider.")
    if res.status_code >= 400:
        raise AIProviderError(f"The provider didn't return a model list ({res.status_code}). Type the model name instead.")
    try:
        data = res.json()
        items = data.get("data") if isinstance(data, dict) else data
        ids = [str(m.get("id") or m.get("name")) for m in items if isinstance(m, dict)]
    except (ValueError, TypeError, AttributeError) as exc:
        raise AIProviderError("The provider sent an unexpected model list. Type the model name instead.") from exc
    ids = sorted({i.removeprefix("models/") for i in ids if i and not NON_CHAT.search(i)})
    return [{"id": i, "label": i} for i in ids]


async def complete(cfg: ProviderConfig, system: str, user_text: str, max_tokens: int = 4096) -> Completion:
    return await complete_with(cfg, system, user_text, max_tokens=max_tokens)


_DEFAULT_OPTS = CallOptions()
EFFORTS = ("low", "medium", "high")
# Models that take `reasoning_effort` (GPT-5 family and o-series). Azure
# deployment names usually keep the model's name ("gpt-5-5").
_REASONING_MODEL = re.compile(r"^(gpt-5|o\d)", re.I)


async def complete_with(
    cfg: ProviderConfig,
    system: str,
    user_text: str,
    *,
    max_tokens: int = 4096,
    model: str | None = None,
    timeout: float | None = None,
    reasoning_effort: str | None = None,
    json_mode: bool = False,
    max_retries: int | None = None,
) -> Completion:
    """complete() with extras for long generation jobs (course studio):
    `model` overrides the connection's model / Azure deployment (same key and
    endpoint), `timeout` in seconds, `reasoning_effort` for GPT-5 models and
    `json_mode` (response_format json_object). Anthropic ignores json_mode
    (the prompt asks for JSON) and uses reasoning_effort as its effort."""
    if reasoning_effort is not None and reasoning_effort not in EFFORTS:
        raise ValueError(f"reasoning_effort must be one of {EFFORTS}")
    if model:
        cfg = replace(cfg, model=model)
    opts = CallOptions(
        timeout=timeout, reasoning_effort=reasoning_effort, json_mode=json_mode, max_retries=max_retries
    )
    if cfg.kind == "anthropic":
        return await _anthropic(cfg, system, user_text, max_tokens, opts)
    if cfg.kind == "openai_compatible":
        return await _openai_compatible(cfg, system, user_text, max_tokens, opts)
    if cfg.kind == "azure_openai":
        return await _azure_openai(cfg, system, user_text, max_tokens, opts)
    raise AIProviderError(f"Unknown provider type {cfg.kind!r}.")


def _chat_extras(cfg: ProviderConfig, opts: CallOptions) -> dict:
    """Optional chat-completions body fields for these options."""
    extra: dict = {}
    if opts.json_mode:
        extra["response_format"] = {"type": "json_object"}
    if opts.reasoning_effort and _REASONING_MODEL.match(cfg.model):
        extra["reasoning_effort"] = opts.reasoning_effort
    return extra


async def _anthropic(
    cfg: ProviderConfig, system: str, user_text: str, max_tokens: int, opts: CallOptions = _DEFAULT_OPTS
) -> Completion:
    if not cfg.api_key:
        raise AIProviderError("This connection has no API key.")
    client = anthropic.AsyncAnthropic(
        api_key=cfg.api_key, base_url=cfg.base_url or None, timeout=opts.timeout or 60,
        max_retries=2 if opts.max_retries is None else opts.max_retries,
    )
    try:
        response = await client.messages.create(
            model=cfg.model,
            max_tokens=max_tokens,
            output_config={"effort": opts.reasoning_effort or "low"},
            system=system,
            messages=[{"role": "user", "content": user_text}],
        )
    except anthropic.AuthenticationError as exc:
        raise AIProviderError("The Anthropic API key was rejected.") from exc
    except anthropic.NotFoundError as exc:
        raise AIProviderError(f"Anthropic doesn't recognise the model {cfg.model!r}.") from exc
    except anthropic.RateLimitError as exc:
        raise AIProviderError("The AI provider is busy (rate limit). Please try again in a minute.") from exc
    except anthropic.BadRequestError as exc:
        log.error("anthropic bad request: %s", exc)
        raise AIProviderError(f"Anthropic rejected the request: {exc.message}") from exc
    except anthropic.APIStatusError as exc:
        log.error("anthropic API error %s: %s", exc.status_code, exc)
        raise AIProviderError("The AI provider had an error. Please try again.", maybe_billed=exc.status_code >= 500) from exc
    except anthropic.APIConnectionError as exc:
        raise AIProviderError("Couldn't reach Anthropic. Please try again.", maybe_billed=True) from exc
    stop = {"refusal": "refusal", "max_tokens": "max_tokens"}.get(response.stop_reason or "", "end")
    text = "".join(block.text for block in response.content if block.type == "text")
    return Completion(text, stop, response.usage.input_tokens, response.usage.output_tokens)


def azure_endpoint(raw: str) -> str:
    """The resource root from whatever the admin pasted (with or without
    /openai, /openai/v1 or a full chat-completions URL)."""
    url = raw.strip().rstrip("/")
    cut = url.find("/openai")
    return url[:cut] if cut != -1 else url


async def _azure_openai(
    cfg: ProviderConfig, system: str, user_text: str, max_tokens: int, opts: CallOptions = _DEFAULT_OPTS
) -> Completion:
    """Azure OpenAI: the v1 API (no api-version), falling back to the classic
    per-deployment URL for older resources. Auth is the `api-key` header."""
    if not cfg.base_url:
        raise AIProviderError("This connection has no Azure endpoint.")
    if not cfg.api_key:
        raise AIProviderError("This connection has no API key.")
    root = azure_endpoint(cfg.base_url)
    messages = [{"role": "system", "content": system}, {"role": "user", "content": user_text}]
    headers = {"Content-Type": "application/json", "api-key": cfg.api_key}
    extra = _chat_extras(cfg, opts)
    v1 = (
        f"{root}/openai/v1/chat/completions",
        {"model": cfg.model, "messages": messages, "max_completion_tokens": max_tokens, **extra},
    )
    classic = (
        f"{root}/openai/deployments/{cfg.model}/chat/completions?api-version=2024-10-21",
        {"messages": messages, "max_completion_tokens": max_tokens, **extra},
    )
    res = None
    try:
        async with httpx.AsyncClient(timeout=opts.timeout or 90) as client:
            for url, body in (v1, classic):
                res = await client.post(url, json=body, headers=headers)
                if res.status_code != 404:
                    break
    except httpx.HTTPError as exc:
        raise AIProviderError(f"Couldn't reach {root}.", maybe_billed=not isinstance(exc, httpx.ConnectError)) from exc
    if res is not None and res.status_code == 404:
        raise AIProviderError(f"Azure couldn't find the deployment {cfg.model!r} at {root}. Check the endpoint and deployment name.")
    return _parse_chat(cfg, res)


async def _openai_compatible(
    cfg: ProviderConfig, system: str, user_text: str, max_tokens: int, opts: CallOptions = _DEFAULT_OPTS
) -> Completion:
    if not cfg.base_url:
        raise AIProviderError("This connection has no API address (base URL).")
    url = cfg.base_url.rstrip("/") + "/chat/completions"
    body: dict = {
        "model": cfg.model,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user_text}],
    }
    # OpenAI's newer models take max_completion_tokens; most others max_tokens.
    body["max_completion_tokens" if "api.openai.com" in url else "max_tokens"] = max_tokens
    body.update(_chat_extras(cfg, opts))
    headers = {"Content-Type": "application/json"}
    if cfg.api_key:
        headers["Authorization"] = f"Bearer {cfg.api_key}"
    try:
        async with httpx.AsyncClient(timeout=opts.timeout or 60) as client:
            res = await client.post(url, json=body, headers=headers)
    except httpx.HTTPError as exc:
        raise AIProviderError(f"Couldn't reach {cfg.base_url}.", maybe_billed=not isinstance(exc, httpx.ConnectError)) from exc
    return _parse_chat(cfg, res)


def _parse_chat(cfg: ProviderConfig, res) -> Completion:
    """Shared error handling + parsing for chat-completions responses."""
    if res.status_code in (401, 403):
        raise AIProviderError("The API key was rejected by the provider.")
    if res.status_code == 404:
        raise AIProviderError(f"Not found: check the API address and the model name {cfg.model!r}.")
    if res.status_code == 429:
        raise AIProviderError("The AI provider is busy or out of credit (429). Please try again later.")
    if res.status_code >= 400:
        try:
            detail = res.json().get("error", {}).get("message") or res.text[:300]
        except ValueError:
            detail = res.text[:300]
        log.error("openai-compatible %s error %s: %s", cfg.base_url, res.status_code, detail)
        raise AIProviderError(
            f"The provider returned an error ({res.status_code}): {detail}", maybe_billed=res.status_code >= 500
        )
    try:
        data = res.json()
        choice = data["choices"][0]
        text = choice["message"].get("content") or ""
        finish = choice.get("finish_reason")
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        raise AIProviderError("The provider sent a response in an unexpected format.") from exc
    stop = "max_tokens" if finish == "length" else "refusal" if finish == "content_filter" else "end"
    usage = data.get("usage") or {}
    details = usage.get("prompt_tokens_details") or {}
    cached = details.get("cached_tokens") if isinstance(details, dict) else None
    return Completion(text, stop, usage.get("prompt_tokens"), usage.get("completion_tokens"), cached)
