from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import get_current_user
from app.core.security import create_token, decode_token, hash_password, verify_password
from app.database import get_db
from app.models.user import Role, User
from app.schemas.user import (
    GoogleAuthRequest,
    PhoneNumberUpdate,
    RefreshRequest,
    TokenPair,
    UserCreate,
    UserLogin,
    UserRead,
)
from app.services.google_contacts import sync_google_contact
from app.services.mailer import trigger_email

router = APIRouter(prefix="/api/auth", tags=["auth"])
settings = get_settings()


def _issue_token_pair(user: User) -> TokenPair:
    has_phone = user.phone_number is not None
    return TokenPair(
        access_token=create_token(user.id, user.role.value, "access", has_phone),
        refresh_token=create_token(user.id, user.role.value, "refresh", has_phone),
    )


@router.post("/register", response_model=TokenPair, status_code=status.HTTP_201_CREATED)
async def register(payload: UserCreate, db: AsyncSession = Depends(get_db)) -> TokenPair:
    existing = await db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        phone_number=payload.phone_number,
        role=Role.STUDENT,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    trigger_email("user_welcome", user.email, {"user_name": user.name, "user_email": user.email})
    sync_google_contact("signup", user.name, user.email, user.phone_number)
    return _issue_token_pair(user)


@router.post("/login", response_model=TokenPair)
async def login(payload: UserLogin, db: AsyncSession = Depends(get_db)) -> TokenPair:
    user = await db.scalar(select(User).where(User.email == payload.email))
    if user is None or user.password_hash is None or not verify_password(
        payload.password, user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    return _issue_token_pair(user)


@router.post("/google", response_model=TokenPair)
async def google_auth(payload: GoogleAuthRequest, db: AsyncSession = Depends(get_db)) -> TokenPair:
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured",
        )

    try:
        claims = google_id_token.verify_oauth2_token(
            payload.id_token, google_requests.Request(), settings.google_client_id
        )
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Google token")

    google_sub = claims["sub"]
    email = claims.get("email")
    if not email or not claims.get("email_verified"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Google email not verified")
    name = claims.get("name") or email.split("@")[0]

    user = await db.scalar(select(User).where(User.google_sub == google_sub))
    if user is None:
        # Link to an existing email/password account with the same
        # (Google-verified) email rather than erroring on a duplicate.
        user = await db.scalar(select(User).where(User.email == email))
        is_new_user = user is None
        if user is not None:
            user.google_sub = google_sub
        else:
            user = User(
                name=name,
                email=email,
                password_hash=None,
                phone_number=None,
                google_sub=google_sub,
                role=Role.STUDENT,
            )
            db.add(user)
        await db.commit()
        await db.refresh(user)
        if is_new_user:
            trigger_email("user_welcome", user.email, {"user_name": user.name, "user_email": user.email})
            sync_google_contact("signup", user.name, user.email, user.phone_number)

    return _issue_token_pair(user)


@router.post("/refresh", response_model=TokenPair)
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)) -> TokenPair:
    token_payload = decode_token(payload.refresh_token)
    if token_payload is None or token_payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user = await db.get(User, UUID(token_payload["sub"]))
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    return _issue_token_pair(user)


@router.get("/me", response_model=UserRead)
async def me(user: User = Depends(get_current_user)) -> User:
    return user


@router.patch("/me/phone", response_model=TokenPair)
async def update_phone(
    payload: PhoneNumberUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TokenPair:
    user.phone_number = payload.phone_number
    await db.commit()
    await db.refresh(user)
    sync_google_contact("phone_gate", user.name, user.email, user.phone_number)
    # Reissue tokens so the access token's has_phone claim flips immediately
    # — otherwise the proxy phone-gate would keep blocking until the old
    # token expires, since JWTs aren't re-checked against the DB per request.
    return _issue_token_pair(user)
