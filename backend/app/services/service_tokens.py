"""Machine tokens by scope (P10-11; docs/HANDOFF.md "Content library import (P10-11)").

A service token lets an outside system (no user login) call one small set of routes. Each scope has at most
one token; only its sha256 is stored (`service_tokens` table), so it can be shown once, when it is made.
Generating a new one replaces the old one straight away, and revoking deletes it.

Scopes:
- "content": the private wm-content repository loading courses through /api/content-library
  (X-Content-Token header). It is deliberately separate from the video pipeline token, which lives in the
  public renderer repository's secrets and must never be able to change course content.
"""

import hashlib
import hmac
import secrets
from datetime import UTC, datetime
from uuid import UUID

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.service_token import ServiceToken

CONTENT = "content"

# scope -> (label, token prefix). The prefix makes a leaked token easy to recognise (secret scanners, logs).
SCOPES: dict[str, tuple[str, str]] = {
    CONTENT: ("Content library (wm-content)", "wmc_"),
}

def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()

def new_token(scope: str) -> str:
    return SCOPES[scope][1] + secrets.token_urlsafe(32)

async def rotate(db: AsyncSession, scope: str, user_id: UUID | None, _retry: bool = True) -> tuple[ServiceToken, str]:
    """A new token for `scope`, replacing the old one (which stops working at the commit). Returns the row and
    the plaintext token, which the caller shows once and never stores or logs."""
    try:
        return await _rotate(db, scope, user_id)
    except IntegrityError:
        # Two admins made the first token at the same moment: the other insert won; rotate that row instead.
        await db.rollback()
        if not _retry:
            raise
        return await rotate(db, scope, user_id, _retry=False)

async def _rotate(db: AsyncSession, scope: str, user_id: UUID | None) -> tuple[ServiceToken, str]:
    token = new_token(scope)
    row = await db.scalar(select(ServiceToken).where(ServiceToken.scope == scope).with_for_update())
    if row is None:
        row = ServiceToken(scope=scope)
        db.add(row)
    row.token_hash = hash_token(token)
    row.hint = token[-4:]
    row.created_at = datetime.now(UTC)
    row.created_by = user_id
    row.last_used_at = None
    await db.commit()
    await db.refresh(row)
    return row, token

async def revoke(db: AsyncSession, scope: str) -> bool:
    res = await db.execute(delete(ServiceToken).where(ServiceToken.scope == scope))
    await db.commit()
    return bool(res.rowcount)

async def check(db: AsyncSession, scope: str, token: str | None) -> bool:
    """True when `token` is the live token of `scope`; also records when it was last used."""
    if not token:
        return False
    row = await db.scalar(select(ServiceToken).where(ServiceToken.scope == scope))
    if row is None or not hmac.compare_digest(hash_token(token), row.token_hash):
        return False
    await db.execute(
        update(ServiceToken).where(ServiceToken.id == row.id).values(last_used_at=datetime.now(UTC))
    )
    await db.commit()
    return True

_BAD_CONTENT_TOKEN = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Bad content token")

async def require_content_token(
    x_content_token: str | None = Header(default=None), db: AsyncSession = Depends(get_db)
) -> None:
    """Dependency for /api/content-library: the X-Content-Token header must be the live "content" token. The
    token itself is never logged or echoed back."""
    if not await check(db, CONTENT, x_content_token):
        raise _BAD_CONTENT_TOKEN
