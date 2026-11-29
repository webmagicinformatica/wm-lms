"""Admin > AI Models: connections to AI providers (app/services/ai_providers.py).
API keys are write-only: stored encrypted, shown back only as the last 4
characters."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import encrypt_secret
from app.core.deps import require_role
from app.database import get_db
from app.models.ai_provider import AIProvider
from app.models.user import Role, User
from app.services.ai_providers import (
    KINDS,
    PRESETS,
    AIProviderError,
    azure_endpoint,
    complete,
    config_from_row,
    list_models,
)

router = APIRouter(prefix="/api/admin/ai-providers", tags=["ai-providers"])


class ProviderRead(BaseModel):
    id: UUID
    name: str
    kind: str
    base_url: str | None
    model: str
    has_key: bool
    key_hint: str | None
    is_active: bool
    created_at: datetime


class ProviderWrite(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    kind: str
    base_url: str | None = Field(default=None, max_length=512)
    model: str = Field(min_length=1, max_length=200)
    # Omit (or null) on edit to keep the saved key; "" clears it.
    api_key: str | None = Field(default=None, max_length=1000)

    @field_validator("kind")
    @classmethod
    def known_kind(cls, v: str) -> str:
        if v not in KINDS:
            raise ValueError(f"kind must be one of {', '.join(KINDS)}")
        return v

    @field_validator("base_url")
    @classmethod
    def https_url(cls, v: str | None) -> str | None:
        v = (v or "").strip() or None
        if v and not (v.startswith("https://") or v.startswith("http://localhost") or v.startswith("http://127.0.0.1")):
            raise ValueError("The API address must start with https://")
        return v


class ModelsRequest(BaseModel):
    kind: str
    base_url: str | None = None
    api_key: str | None = None
    # When editing without re-typing the key, use the saved one.
    provider_id: UUID | None = None


class ModelsResult(BaseModel):
    models: list[dict]
    error: str | None = None


class TestResult(BaseModel):
    ok: bool
    message: str


def _read(p: AIProvider) -> ProviderRead:
    return ProviderRead(
        id=p.id, name=p.name, kind=p.kind, base_url=p.base_url, model=p.model,
        has_key=bool(p.encrypted_api_key), key_hint=p.key_hint, is_active=p.is_active, created_at=p.created_at,
    )


def _apply(p: AIProvider, payload: ProviderWrite) -> None:
    if payload.kind == "openai_compatible" and not payload.base_url:
        raise HTTPException(status_code=422, detail="OpenAI-compatible connections need an API address.")
    if payload.kind == "azure_openai":
        if not payload.base_url:
            raise HTTPException(status_code=422, detail="Azure connections need your resource endpoint.")
        payload.base_url = azure_endpoint(payload.base_url)
    p.name = payload.name.strip()
    p.kind = payload.kind
    p.base_url = payload.base_url if payload.kind in ("openai_compatible", "azure_openai") else None
    p.model = payload.model.strip()
    if payload.api_key is not None:
        key = payload.api_key.strip()
        p.encrypted_api_key = encrypt_secret(key) if key else None
        p.key_hint = key[-4:] if key else None


async def _get(db: AsyncSession, provider_id: UUID) -> AIProvider:
    p = await db.get(AIProvider, provider_id)
    if p is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Connection not found")
    return p


@router.get("/presets")
async def presets(_: User = Depends(require_role(Role.ADMIN))) -> list[dict]:
    return PRESETS


@router.post("/models", response_model=ModelsResult)
async def provider_models(
    payload: ModelsRequest, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> ModelsResult:
    """The model names a key can use, for the admin form's dropdown."""
    key = (payload.api_key or "").strip()
    if not key and payload.provider_id:
        saved = await db.get(AIProvider, payload.provider_id)
        if saved is not None:
            key = config_from_row(saved).api_key
    try:
        return ModelsResult(models=await list_models(payload.kind, (payload.base_url or "").strip() or None, key))
    except AIProviderError as exc:
        return ModelsResult(models=[], error=str(exc))


@router.get("", response_model=list[ProviderRead])
async def list_providers(_: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)) -> list[ProviderRead]:
    return [_read(p) for p in await db.scalars(select(AIProvider).order_by(AIProvider.created_at))]


@router.post("", response_model=ProviderRead, status_code=201)
async def create_provider(
    payload: ProviderWrite, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> ProviderRead:
    p = AIProvider()
    _apply(p, payload)
    # The first connection becomes the active one.
    p.is_active = (await db.scalar(select(AIProvider.id).limit(1))) is None
    db.add(p)
    await db.commit()
    return _read(p)


@router.put("/{provider_id}", response_model=ProviderRead)
async def update_provider(
    provider_id: UUID, payload: ProviderWrite, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> ProviderRead:
    p = await _get(db, provider_id)
    _apply(p, payload)
    await db.commit()
    return _read(p)


@router.post("/{provider_id}/activate", response_model=ProviderRead)
async def activate_provider(
    provider_id: UUID, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> ProviderRead:
    p = await _get(db, provider_id)
    await db.execute(update(AIProvider).values(is_active=False))
    p.is_active = True
    await db.commit()
    return _read(p)


@router.delete("/{provider_id}", status_code=204)
async def delete_provider(
    provider_id: UUID, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> None:
    p = await _get(db, provider_id)
    await db.delete(p)
    await db.commit()


@router.post("/{provider_id}/test", response_model=TestResult)
async def test_provider(
    provider_id: UUID, _: User = Depends(require_role(Role.ADMIN)), db: AsyncSession = Depends(get_db)
) -> TestResult:
    """Sends one tiny request, so the admin knows the key and model work."""
    p = await _get(db, provider_id)
    try:
        result = await complete(
            config_from_row(p),
            "You are a connection test. Reply with exactly: OK",
            "Reply with OK.",
            max_tokens=1024,
        )
    except AIProviderError as exc:
        return TestResult(ok=False, message=str(exc))
    reply = (result.text or "").strip()[:80] or "(empty reply)"
    return TestResult(ok=True, message=f"Connected. {p.model} replied: {reply}")
