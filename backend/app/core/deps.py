from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_token
from app.database import get_db
from app.models.user import Role, User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login", auto_error=False)

credentials_exception = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = decode_token(token)
    if payload is None or payload.get("type") != "access":
        raise credentials_exception

    user_id = payload.get("sub")
    if user_id is None:
        raise credentials_exception

    user = await db.get(User, UUID(user_id))
    if user is None or not token_satisfies_mfa(user, payload):
        raise credentials_exception
    return user


async def get_current_user_optional(
    token: str | None = Depends(optional_oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User | None:
    """Same decode as get_current_user, but returns None instead of raising.

    For endpoints that behave differently for logged-in vs. anonymous callers
    (e.g. preview lessons) without requiring authentication outright.
    """
    if token is None:
        return None

    payload = decode_token(token)
    if payload is None or payload.get("type") != "access":
        return None

    user_id = payload.get("sub")
    if user_id is None:
        return None

    user = await db.get(User, UUID(user_id))
    if user is None or not token_satisfies_mfa(user, payload):
        return None
    return user


def token_satisfies_mfa(user: User, payload: dict) -> bool:
    """With two-step sign-in on, only tokens minted after the second step
    (claim "mfa") count, and only if that step was passed with the account's
    current authenticator: `mfa_at` (carried through refreshes) must not be
    older than `totp_enabled_at`, which is set again on every enrolment and
    on "move to a new phone". So tokens from before 2FA was switched on,
    from a first step alone, or from before an admin reset or a phone
    replacement are refused (P6-07)."""
    if user.totp_enabled_at is None:
        return True
    if payload.get("mfa") is not True:
        return False
    mfa_at = payload.get("mfa_at")
    if not isinstance(mfa_at, (int, float)):
        return False
    return int(mfa_at) >= int(user.totp_enabled_at.timestamp())


def require_role(*allowed_roles: Role):
    async def _check(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action",
            )
        return user

    return _check


def ensure_course_owner_or_admin(user: User, course_instructor_id: UUID) -> None:
    """Call from a route handler after loading the Course row (Phase 1+).

    Not a FastAPI dependency itself: ownership can only be checked once the
    course has been fetched from the DB, so this is a plain guard function
    route handlers call inline rather than a Depends()-able sub-dependency.
    """
    if user.role == Role.ADMIN:
        return
    if user.role == Role.INSTRUCTOR and user.id == course_instructor_id:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not own this course",
    )


def ensure_content_owner_or_admin(user: User, content_instructor_id: UUID) -> None:
    """Same pattern as ensure_course_owner_or_admin, for standalone library
    content (Lesson/Lab/ReferenceDocument), which is owned by whoever
    authored it rather than by any one course it's attached to."""
    if user.role == Role.ADMIN:
        return
    if user.role == Role.INSTRUCTOR and user.id == content_instructor_id:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not own this content",
    )
